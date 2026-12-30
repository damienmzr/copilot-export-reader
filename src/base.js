// What every view shares: the state, and a few interface elements.
import { t, tx, num, longDate, shortDate, setDictionaries } from './i18n.js';
import { latestByType, pseudonymizer, isActive, sum } from './reader.js';
import { currentTabs } from './settings.js';
import { domainsOf, onlyDomain } from './domain.js';

// Set by the SharePoint web part, which runs this page in a frame: where the exports come from. Null for a page opened from a computer.
export const host = window.copilotHost || null;
const readJson = id => JSON.parse(document.getElementById(id).textContent);
export const { schemas, examples, examplesDate, version, dictionaries } = readJson('data');
export const config = readJson('config');
setDictionaries(dictionaries);
config.tabs = currentTabs(config.tabs);

const noFilter = { search: '', license: '', profile: '', usage: '', department: '' };
export const state = {
  files: [],                    // exports that were read
  tab: config.tabs[0] || 'files',
  domain: '',                   // one domain for every tab, or all of them
  sample: false,                // true while the fictional data is shown
  licenses: config.licenses,
  purchased: config.purchasedLicenses,
  hideNames: config.hideNames,
  replay: true,                 // true when the entrance of numbers and charts is animated
  sort: {},                     // sort order of each table
  filters: { ...noFilter }
};

// app.js puts the function that redraws the screen here.
export const screen = { draw: () => {}, language: () => {} };
export const goTo = (tab, filters) => { state.tab = tab; if (filters) state.filters = { ...noFilter, ...filters }; screen.draw(true); };

// ---------- the files, all of them or one domain
// Computed again only when a file, a period or the domain changes.
export const once = (compute, read = visibleFiles) => {
  let seen = [], result, done = false;
  return () => { const files = read(), now = files.flatMap(f => [f, f.period.start, f.period.end]); if (!done || now.length !== seen.length || now.some((v, i) => v !== seen[i])) { seen = now; result = compute(files); done = true; } return result; };
};
export const everyFile = () => state.files;
export const domains = once(domainsOf, everyFile);
let cut = { domain: '' };
export function visibleFiles() {
  if (!state.domain) return state.files;
  if (cut.domain !== state.domain) { const domain = state.domain; cut = { domain, read: once(files => onlyDomain(files, domain), everyFile) }; }
  return cut.read();
}
// Without the exports that only know the whole organization.
export const countedFiles = () => visibleFiles().filter(f => !f.whole);
// The number of licenses is the one of the organization: it says nothing about one domain.
export const assigned = () => state.domain ? null : state.licenses;
export const bought = () => state.domain ? null : state.purchased;

// ---------- HTML elements
export function h(tag, props, ...children) {
  const e = document.createElement(tag);
  for (const [name, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (name.startsWith('on')) e.addEventListener(name.slice(2), v);
    else if (name === 'style') e.style.cssText = v;
    else if (name === 'tip') tooltip(e, v);
    else e.setAttribute(name, v === true ? '' : v);
  }
  e.append(...children.flat(9).filter(x => x != null && x !== false));
  return e;
}

// The content is a text, or [name, value], or a function that returns one of them.
export function tooltip(e, content, { manual = false } = {}) {
  const tip = document.getElementById('tip');
  const show = x => {
    const c = typeof content === 'function' ? content() : content; if (c == null) return hide();
    if (Array.isArray(c)) tip.replaceChildren(h('b', {}, c[1]), c[0]); else tip.textContent = c;
    layer().append(tip); tip.hidden = false;
    const r = e.getBoundingClientRect(), b = tip.getBoundingClientRect(), px = x.clientX ?? r.left + r.width / 2, py = x.clientY ?? r.top;
    tip.style.left = Math.max(8, Math.min(window.innerWidth - b.width - 8, px + 14)) + 'px';
    tip.style.top = Math.max(8, py - b.height - 12) + 'px';
  };
  const hide = () => { tip.hidden = true; };
  if (!manual) { e.addEventListener('pointermove', show); e.addEventListener('pointerleave', hide); e.addEventListener('focus', show); e.addEventListener('blur', hide); }
  return [show, hide];
}
// An open dialog covers everything else: what floats goes inside it.
const layer = () => [...document.querySelectorAll('dialog[open]')].at(-1) || document.body;

// ---------- words
export const credits = n => num(n, Math.abs(n) < 100 ? 2 : 0);
export const people = n => n === 1 ? t('1 person') : t('{n} people', { n });
export const rowCount = n => n === 1 ? t('1 row') : t('{n} rows', { n });
export const periodText = f => f.schema.family === 'inventory' ? (f.period.end ? t('on {date}', { date: longDate(f.period.end) }) : t('no period')) : !f.period.end ? t('unknown period')
  : t(f.period.certain ? tx('{start} to {end}') : tx('{start} to {end}, to confirm'), { start: (f.period.start?.slice(0, 4) === f.period.end.slice(0, 4) ? shortDate : longDate)(f.period.start), end: longDate(f.period.end) });
// The period of an export that does not contain it, typed by the user.
export function enterPeriod(f, { start, end }) {
  f.period = { start, end, certain: !!(start && end), byHand: true, source: { text: tx('entered by you') } }; f.alerts = f.alerts.filter(a => !/^(Period to confirm|Unknown period)/.test(a.text));
}
export const sourceText = f => [t(f.schema.title), periodText(f), state.domain].filter(Boolean).join(', ');

const personLabel = () => t('Person');
let alias = pseudonymizer(personLabel);
export const forgetPeople = () => { alias = pseudonymizer(personLabel); };
export const currentAlias = () => state.hideNames ? alias : null;
export const personName = (user, name) => !user ? t('not specified') : state.hideNames ? alias(user) : name || user;

// ---------- blocks
export const fileOf = type => { const f = latestByType(visibleFiles())[type]; return f?.rows.length ? f : null; };
// Why an export that was added shows nothing for the chosen domain.
export const emptyForDomain = type => { const f = state.domain ? latestByType(state.files)[type] : null; return f?.rows.length ? (latestByType(visibleFiles())[type].whole ? t('Whole organization only') : t('Nothing for {domain}', { domain: state.domain })) : null; };
export const showAll = () => { state.domain = ''; screen.draw(); };
export const button = (label, action, style = '') => h('button', { type: 'button', class: `btn ${style}`, onclick: action }, label);
export const card = (title, note, ...content) => h('section', { class: 'card' }, h('h3', {}, title), note && h('p', { class: 'note' }, note), h('div', { class: 'body' }, content));
export const group = (style, ...content) => h('div', { class: style }, content);

export function missingExport(type) {
  const s = schemas.find(x => x.id === type), empty = emptyForDomain(type);
  if (empty) return h('div', { class: 'absent' }, h('p', {}, `${empty}. ${t(s.title)}.`), button(t('Show all domains'), showAll, 'link'));
  return h('div', { class: 'absent' }, h('p', {}, t('Missing export: “{title}”.', { title: t(s.title) })), h('p', { class: 'note' }, `${t(s.console)}, ${t(s.path)}.`));
}
// Draws the card when the export is there, says where to find it otherwise.
export const cardFor = (type, title, draw) => { const f = fileOf(type); return f ? draw(f) : card(title, null, missingExport(type)); };

// Where the numbers come from, in one discreet line.
export const sources = (...files) => h('p', { class: 'source' }, files.filter(Boolean).map(f => h('span', {}, sourceText(f))));

// A few buttons, one of them chosen.
export function choices(list, chosen, action, label) {
  const box = h('div', { class: 'choices', role: 'group', 'aria-label': label }, list.map(([id, name]) => h('button', { type: 'button', 'data-id': id, 'aria-pressed': String(id === chosen), onclick: () => { for (const b of box.children) b.setAttribute('aria-pressed', String(b.dataset.id === id)); action(id); } }, name)));
  return box;
}

// ---------- the same questions, asked by several views
export const activeRows = f => f.rows.filter(r => isActive(r, f.period));
export const total = (f, field) => sum(f.rows, field);

// A click on a header sorts. In a column: get reads the value, show formats it, num marks a number, main sorts first (up: from the smallest).
export function table(id, rows, columns, { limit = 25, open, can = () => true } = {}) {
  const main = columns.findIndex(c => c.main), sort = state.sort[id] ||= { i: main >= 0 ? main : Math.max(0, columns.findIndex(c => c.num)), way: columns[main]?.up || -1, all: false };
  const column = columns[sort.i] || columns[0];
  const sorted = [...rows].sort((a, b) => {
    const x = column.get(a), y = column.get(b); if (x == null || y == null) return (x == null) - (y == null);
    return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y))) * sort.way;
  });
  const box = h('div', {}), again = () => box.replaceWith(table(id, rows, columns, { limit, open, can }));
  const sortBy = i => { sort.way = sort.i === i ? -sort.way : columns[i].num ? -1 : 1; sort.i = i; again(); };
  const head = (c, i) => h('th', { class: c.num && 'n', 'aria-sort': sort.i === i ? (sort.way < 0 ? 'descending' : 'ascending') : null },
    h('button', { type: 'button', onclick: () => sortBy(i) }, c.title, sort.i === i ? (sort.way < 0 ? ' ↓' : ' ↑') : ''));
  const cell = (c, r) => {
    const x = c.get(r);
    return h('td', { class: c.num && 'n', title: typeof x === 'string' && x.length > 38 ? x : null }, x == null || x === '' ? h('span', { class: 'empty' }, '·') : c.show ? c.show(x, r) : typeof x === 'number' ? num(x, 2) : x);
  };
  box.append(h('div', { class: sort.all ? 'scroll tall' : 'scroll', tabindex: 0 }, h('table', {},
    h('thead', {}, h('tr', {}, columns.map(head))),
    h('tbody', {}, sorted.slice(0, sort.all ? Infinity : limit).map(r => h('tr', open && can(r) ? { class: 'clickable', tabindex: 0, onclick: () => open(r), onkeydown: e => { if (e.code === 'Enter' && e.target === e.currentTarget) open(r); } } : {}, columns.map(c => cell(c, r))))))));
  if (sorted.length > limit && !sort.all) box.append(button(t('Show all {n} rows', { n: sorted.length }), () => { sort.all = true; again(); }, 'link'));
  return box;
}

export function download(name, content, type = 'text/csv') {
  const url = URL.createObjectURL(new Blob([content], { type }));
  h('a', { href: url, download: name }).click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}
