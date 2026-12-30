// Start-up, file reading and navigation.
import { t, num, languages, currentLanguage, setLanguage } from './i18n.js';
import { readExport, contentToKeep } from './reader.js';
import { h, host, config, state, screen, schemas, examples, examplesDate, version, button, forgetPeople, domains } from './base.js';
import { search } from './sheet.js';
import { present, canPresent } from './present.js';
import { DISPLAYS, mergeSettings, readSettings } from './settings.js';
import { memory, recall, remember } from './memory.js';
import { overview, BLOCKS } from './views/overview.js';
import { priorities } from './views/priorities.js';
import { adoption } from './views/adoption.js';
import { users } from './views/users.js';
import { agents } from './views/agents.js';
import { platformView } from './views/platform.js';
import { creditsView } from './views/credits.js';
import { cowork } from './views/cowork.js';
import { welcome, files } from './views/files.js';
import { exportView } from './views/export.js';
import { customize } from './views/customize.js';

const originalPage = '<!doctype html>\n' + document.documentElement.outerHTML; // before any change
const $ = id => document.getElementById(id);
const address = new URLSearchParams(location.search);                          // ?lang=fr, ?demo and ?display=figures

// To add a tab: write its view in src/views/, import it above, add it here, then name it in config.json.
const TABS = [overview, priorities, adoption, agents, platformView, creditsView, users, cowork];
config.knownTabs = TABS.map(o => o.id);                                         // so that a newer page knows which of its tabs these settings never saw
const customizeView = customize(TABS, originalPage);
const TOOLS = [files, exportView, customizeView];

// ---------- reading files
const SAMPLE_LICENSES = 240, SAMPLE_PURCHASED = 260;
const localDay = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);

async function decode(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const code = bytes[0] === 0xff && bytes[1] === 0xfe ? 'utf-16le' : bytes[0] === 0xfe && bytes[1] === 0xff ? 'utf-16be' : 'utf-8';
  const content = new TextDecoder(code).decode(bytes);
  return code === 'utf-8' && content.includes('\uFFFD') ? new TextDecoder('windows-1252').decode(bytes) : content;
}
const sortFiles = () => state.files.sort((a, b) => (a.schema?.order ?? 99) - (b.schema?.order ?? 99));

async function addFiles(list) {
  if (state.sample) { state.files = []; state.sample = false; state.licenses = config.licenses; state.purchased = config.purchasedLicenses; forgetPeople(); }
  for (const file of list) {
    const content = await decode(file), day = localDay(new Date(file.lastModified)), f = readExport(schemas, file.name, content, day), read = Object.assign(f, { origin: { content: contentToKeep(f, content), day } }), i = state.files.findIndex(x => x.name === file.name);
    if (i >= 0) state.files[i] = read; else state.files.push(read);
  }
  sortFiles();
  state.tab = state.files.some(f => f.schema && f.rows.length) ? firstTab() : 'files';
  draw(true);
}

function readSample() {
  const set = examples[currentLanguage()] || examples.en;
  state.files = set.map(e => readExport(schemas, e.name, e.content, examplesDate)); sortFiles(); forgetPeople();
}
function trySample() {
  readSample(); state.sample = true; state.licenses ||= SAMPLE_LICENSES; state.purchased ||= SAMPLE_PURCHASED; state.tab = firstTab(); draw(true);
}

$('picker').addEventListener('change', e => { addFiles([...e.target.files]); e.target.value = ''; });
window.addEventListener('dragover', e => { e.preventDefault(); document.body.classList.add('dragging'); });
window.addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('dragging'); });
window.addEventListener('drop', e => {
  e.preventDefault(); document.body.classList.remove('dragging');
  const list = [...e.dataTransfer.files].filter(f => /\.csv$/i.test(f.name)); if (list.length) addFiles(list);
});
$('hide').addEventListener('change', e => { state.hideNames = e.target.checked; state.filters.search = ''; draw(); });

// ---------- language
const languageName = code => { const name = new Intl.DisplayNames(code, { type: 'language' }).of(code); return name[0].toUpperCase() + name.slice(1); };
function chooseLanguage(code) {
  setLanguage(code, navigator.language); document.documentElement.lang = currentLanguage();
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);
  $('language').setAttribute('aria-label', t('Language'));
  $('language').replaceChildren(...languages().map(c => h('option', { value: c, selected: c === currentLanguage() }, languageName(c))));
  $('version').textContent = `Copilot Export Reader ${version}. ${t('Not affiliated with Microsoft.')}`;
  if (state.sample) readSample();
}
$('language').addEventListener('change', e => { chooseLanguage(e.target.value); draw(); });

// ---------- appearance
const visibleTabs = () => TABS.filter(o => config.tabs.includes(o.id));
const firstTab = () => visibleTabs()[0]?.id || 'files';
const isLight = hex => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); return (r * 299 + g * 587 + b * 114) / 1000 > 150; };
const HEX = /^#[0-9a-f]{6}$/i, IMAGE = /^data:image\/(png|jpeg|webp|svg\+xml)[;,]/;
const pageTitle = () => config.title || t('Copilot usage');

function applyConfig() {
  const root = document.documentElement.style; document.body.dataset.display = config.display;
  for (const [name, color] of Object.entries(config.colors)) if (HEX.test(color)) root.setProperty(`--${name}`, color);
  root.setProperty('--on-header', isLight(config.colors.header) ? '#0b0f0d' : '#ffffff');
  document.title = [pageTitle(), config.organization].filter(Boolean).join(' · ');
  const logo = IMAGE.test(config.logo || '') && h('img', { src: config.logo, class: config.logoOnWhite && 'on-white', alt: config.organization || 'Logo' });
  $('brand').replaceChildren(...[logo, h('h1', {}, pageTitle())].filter(Boolean));
  $('organization').textContent = config.organization || ''; $('note').textContent = config.note || '';
  $('privacy').textContent = host ? t('Your files are read from the SharePoint library, in this page. Nothing is sent anywhere else.') : memory.on ? t('Your files are read in this page, on your computer. Nothing is sent. They are kept in this browser.') : t('Your files are read in this page, on your computer. Nothing is sent, nothing is kept after you close it.');
}

// One domain for the whole page. It only appears when the exports name several.
function scope(view) {
  const list = domains(); if (!list.some(d => d.domain === state.domain)) state.domain = '';
  if (list.length < 2 || [files, customizeView].includes(view)) return [];
  return [h('select', { class: state.domain && 'on', 'aria-label': t('Domain'), onchange: e => { state.domain = e.target.value; draw(true); } }, h('option', { value: '' }, t('All domains')), list.map(d => h('option', { value: d.domain, selected: d.domain === state.domain }, `${d.domain} (${num(d.people)})`)))];
}

function draw(top) {
  state.replay = !!top;
  const filled = state.files.length > 0, current = [...TABS, ...TOOLS].find(v => v.id === state.tab) || files;
  $('tip').hidden = true; applyConfig(); $('scope').replaceChildren(...(filled ? scope(current) : []));
  const link = v => h('button', { type: 'button', 'aria-current': v === current ? 'page' : null, onclick: () => { state.tab = v.id; draw(true); } }, t(v.title));
  $('tabs').hidden = !filled; $('tabs').replaceChildren(...visibleTabs().map(link));
  $('tools').replaceChildren(...(filled ? TOOLS : [customizeView]).map(link));
  $('find').replaceChildren(...(filled ? [search()] : []));
  $('present').hidden = !filled || !canPresent(); $('hide-block').hidden = !filled; $('hide').checked = state.hideNames;
  const banner = state.sample && h('div', { class: 'sample' }, h('b', {}, t('Fictional data')), h('span', {}, t('None of these people exist.')), button(t('Read my files'), () => $('picker').click(), 'link'));
  const wrong = state.files.filter(f => f.schema && f.alerts.some(a => a.level === 'error')).length, aside = state.files.filter(f => !f.schema).length, periods = state.files.filter(f => f.schema && f.rows.length && f.schema.family !== 'inventory' && !(f.period.start && f.period.end)).length;
  const check = filled && !state.sample && current !== files && wrong + aside + periods > 0 && h('div', { class: 'sample check' }, wrong > 0 && h('span', {}, t('Files without usable data: {n}', { n: wrong })), aside > 0 && h('span', {}, t('Files not recognized: {n}', { n: aside })), periods > 0 && h('span', {}, t('Periods to fill in: {n}', { n: periods })), button(t('See the files'), () => { state.tab = 'files'; draw(true); }, 'link'));
  $('view').className = `view-${filled || current === customizeView ? current.id : 'welcome'}`;
  $('notice').replaceChildren(...[banner, check].filter(Boolean)); document.body.classList.toggle('fit', filled && current === overview);
  $('view').replaceChildren(...[filled || current === customizeView ? current.draw() : welcome(trySample)].flat(9).filter(Boolean));
  remember();
  if (top) { window.scrollTo(0, 0); $('tabs').querySelector('[aria-current]')?.scrollIntoView({ inline: 'center', block: 'nearest' }); }
}

$('present').addEventListener('click', present);
screen.draw = draw; screen.language = chooseLanguage;
async function start() {
  // In SharePoint, the settings come from the config.json of the library. The example opens as it is, and leaves what was kept alone.
  const kept = host ? host.settings && readSettings(host.settings) : address.has('demo') ? null : await recall();
  if (kept) { Object.assign(config, mergeSettings(config, kept, TABS.map(o => o.id), Object.keys(BLOCKS))); state.licenses = config.licenses; state.purchased = config.purchasedLicenses; if (host) state.hideNames = config.hideNames; }
  sortFiles();
  chooseLanguage(address.get('lang') || (host?.language && config.language === 'auto' ? host.language.slice(0, 2) : config.language));
  if (DISPLAYS.includes(address.get('display'))) config.display = address.get('display');
  state.tab = firstTab();
  if (address.has('demo')) trySample(); else if (host?.files.length) await addFiles(host.files); else draw();
}
start();
