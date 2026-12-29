// Start-up, file reading and navigation.
import { t, tx, num, percent, languages, currentLanguage, setLanguage } from './i18n.js';
import { readExport, profileCounts, sum } from './reader.js';
import { h, config, state, screen, schemas, examples, examplesDate, version, fileOf, periodText, button, forgetPeople } from './base.js';
import { ring } from './charts.js';
import { overview, activeRows } from './views/overview.js';
import { users } from './views/users.js';
import { licenses } from './views/licenses.js';
import { agents } from './views/agents.js';
import { creditsView } from './views/credits.js';
import { cowork } from './views/cowork.js';
import { indicatorsView } from './views/indicators.js';
import { compare } from './views/compare.js';
import { welcome, files } from './views/files.js';
import { exportView } from './views/export.js';
import { customize } from './views/customize.js';

const originalPage = '<!doctype html>\n' + document.documentElement.outerHTML; // before any change
const $ = id => document.getElementById(id);
const address = new URLSearchParams(location.search);                          // ?lang=fr and ?demo

// To add a tab: write its view in src/views/, import it above, add it here, then name it in config.json.
const TABS = [overview, users, licenses, agents, creditsView, cowork, indicatorsView, compare];
const customizeView = customize(TABS, originalPage);
const TOOLS = [files, exportView, customizeView];

// ---------- reading files
const SAMPLE_LICENSES = 240;
const localDay = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);

async function decode(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const code = bytes[0] === 0xff && bytes[1] === 0xfe ? 'utf-16le' : bytes[0] === 0xfe && bytes[1] === 0xff ? 'utf-16be' : 'utf-8';
  const content = new TextDecoder(code).decode(bytes);
  return code === 'utf-8' && content.includes('\uFFFD') ? new TextDecoder('windows-1252').decode(bytes) : content;
}
const sortFiles = () => state.files.sort((a, b) => (a.schema?.order ?? 99) - (b.schema?.order ?? 99));

async function addFiles(list) {
  if (state.sample) { state.files = []; state.sample = false; state.licenses = config.licenses; forgetPeople(); }
  for (const file of list) {
    const read = readExport(schemas, file.name, await decode(file), localDay(new Date(file.lastModified))), i = state.files.findIndex(x => x.name === file.name);
    if (i >= 0) state.files[i] = read; else state.files.push(read);
  }
  sortFiles();
  state.tab = state.files.some(f => !f.schema || f.alerts.some(a => a.level === 'error')) ? 'files' : firstTab();
  draw(true);
}

function readSample() {
  const set = examples[currentLanguage()] || examples.en;
  state.files = set.map(e => readExport(schemas, e.name, e.content, examplesDate)); sortFiles(); forgetPeople();
}
function trySample() {
  readSample(); state.sample = true; state.licenses ||= SAMPLE_LICENSES; state.tab = firstTab(); draw(true);
}

$('picker').addEventListener('change', e => { addFiles([...e.target.files]); e.target.value = ''; });
addEventListener('dragover', e => { e.preventDefault(); document.body.classList.add('dragging'); });
addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('dragging'); });
addEventListener('drop', e => {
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
  const root = document.documentElement.style;
  for (const [name, color] of Object.entries(config.colors)) if (HEX.test(color)) root.setProperty(`--${name}`, color);
  root.setProperty('--on-header', isLight(config.colors.header) ? '#0b0f0d' : '#ffffff');
  document.title = [pageTitle(), config.organization].filter(Boolean).join(' · ');
  const logo = IMAGE.test(config.logo || '') ? h('img', { src: config.logo, alt: config.organization || 'Logo' }) : config.organization && h('span', {}, config.organization);
  $('brand').replaceChildren(...(logo ? [logo] : [])); $('note').textContent = config.note || '';
}

// A translated sentence whose numbers are in bold.
const sentence = (text, vars) => t(text).split(/(\{\w+\})/).map(part => { const name = part.match(/^\{(\w+)\}$/)?.[1]; return !name ? part : typeof vars[name] === 'number' ? h('b', {}, num(vars[name])) : vars[name]; });

function headline() {
  const f = state.files.length ? fileOf('copilot-users') : null, title = h('h1', {}, pageTitle());
  if (!f) return [h('div', {}, title, h('p', {}, state.files.length ? t('Add the export of the Copilot report to see your usage rate.') : t('Who uses Copilot, which agents are useful, where credits go: your Microsoft exports, readable at last.')))];
  const n = activeRows(f).length, regular = sum(profileCounts(f, config).slice(2), 'value'), period = periodText(f);
  if (!state.licenses) return [h('div', {}, title, h('p', {}, sentence(tx('{n} people with a license used Copilot, {period}.'), { n, period })),
    h('label', { class: 'licenses' }, t('Assigned licenses, to get a rate'), h('input', { type: 'number', min: 1, onchange: e => { state.licenses = Math.round(+e.target.value) || null; draw(); } })))];
  return [ring(n / state.licenses, percent(n, state.licenses), t('active')), h('div', {}, title,
    h('p', {}, sentence(tx('{n} people used Copilot out of {licenses} assigned licenses, and {regular} of them on at least {days} days. Period: {period}.'), { n, licenses: state.licenses, regular, days: String(config.regularDays), period })))];
}

function draw(top) {
  const filled = state.files.length > 0, current = [...TABS, ...TOOLS].find(v => v.id === state.tab) || files;
  $('tip').hidden = true; applyConfig();
  const link = v => h('button', { type: 'button', 'aria-current': v === current ? 'page' : null, onclick: () => { state.tab = v.id; draw(true); } }, t(v.title));
  $('headline').replaceChildren(...headline());
  $('tabs').hidden = !filled; $('tabs').replaceChildren(...visibleTabs().map(link));
  $('tools').replaceChildren(...(filled ? TOOLS : [customizeView]).map(link));
  $('hide-block').hidden = !filled; $('hide').checked = state.hideNames;
  const banner = state.sample && h('div', { class: 'sample' }, h('b', {}, t('Fictional data')), h('span', {}, t('None of these people exist.')), button(t('Read my files'), () => $('picker').click(), 'link'));
  $('view').replaceChildren(...[banner, filled || current === customizeView ? current.draw() : welcome(trySample)].flat(9).filter(Boolean));
  if (top) { scrollTo(0, 0); $('tabs').querySelector('[aria-current]')?.scrollIntoView({ inline: 'center', block: 'nearest' }); }
}

screen.draw = draw;
chooseLanguage(address.get('lang') || config.language);
state.tab = firstTab();
if (address.has('demo')) trySample(); else draw();
