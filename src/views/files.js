// Welcome screen, added files and the list of recognized exports.
import { t, tx } from '../i18n.js';
import { h, host, state, schemas, rowCount, button, card, screen, enterPeriod } from '../base.js';
import { memory, keepFiles } from '../memory.js';

const LEVELS = { error: tx('Error'), warning: tx('To check'), info: tx('Good to know') }, HIDDEN = { yes: tx('Names hidden.'), partly: tx('Names partly hidden.'), no: tx('Names in clear text.') };
const pick = () => document.getElementById('picker').click();

function dateField(f, side) {
  return h('input', { type: 'date', value: f.period[side] || '', 'aria-label': side === 'end' ? t('End of the period') : t('Start of the period'), onchange: e => {
    const p = { ...f.period, [side]: e.target.value || null };
    if (p.start && p.end && p.start > p.end) { e.target.value = f.period[side] || ''; return; }
    enterPeriod(f, p); screen.draw();
  } });
}

const knownExports = () => h('div', { class: 'exports' }, schemas.map(s => h('details', {}, h('summary', {}, t(s.title), h('small', {}, t(s.console))),
  h('div', {}, h('p', {}, t(s.path)), h('p', { class: 'note' }, `${t(s.grain)} ${t(s.population)}`), h('p', { class: 'note' }, t('Period: {source}', { source: t(s.period.text) })), h('p', { class: 'note' }, t('File name:'), ' ', h('code', {}, s.file)), h('ul', { class: 'note' }, s.pitfalls.map(p => h('li', {}, t(p))))))));

// Off unless it is ticked: the exports contain names.
// In SharePoint: everyone who can read the library sees the same exports.
const openLibrary = () => host && button(t('Open the library'), () => window.open(host.library, '_blank', 'noopener'), 'primary'), localOnly = () => host && h('p', { class: 'note' }, t('A file added here is only read on your screen. Put it in the library to share it.'));
const keepChoice = () => memory.working && h('div', { class: 'keep' },
  h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: memory.on, onchange: async e => { await keepFiles(e.target.checked); screen.draw(); } }), t('Keep my files and settings on this computer')),
  h('p', { class: 'note' }, memory.failed ? t('This browser refused to keep the files.') : memory.on ? t('In this browser only, not encrypted. Untick to erase everything.') : t('They will be there the next time you open the page, in this browser only.')));

export const welcome = trySample => [
  h('div', { class: 'card drop' }, h('h2', {}, host ? t('The library contains no export') : t('Drop your Copilot exports here')), h('p', {}, t('One CSV file is enough to start. Keep its original name: it often contains the period.')),
    h('div', { class: 'actions' }, openLibrary(), button(t('Choose files'), pick, host ? '' : 'primary'), button(t('See an example with fictional data'), trySample)), keepChoice(),
    localOnly() || h('p', { class: 'note' }, t('Your files are read in this page, on your computer. Nothing is sent.'))),
  card(t('Where to find the exports'), t('{n} exports recognized, recorded on December 29, 2026.', { n: schemas.length }), knownExports())];

export const files = {
  id: 'files', title: tx('Files'),
  draw() {
    const line = f => {
      const alerts = f.alerts.filter(a => !/^Period to confirm/.test(a.text));
      return h('li', {},
        h('div', {}, h('h4', {}, f.schema ? t(f.schema.title) : t('File not recognized')), h('p', { class: 'filename' }, f.name),
          f.schema ? [h('p', { class: 'note' }, `${rowCount(f.rows.length)}. ${t(f.schema.grain)} ${f.hidden ? t(HIDDEN[f.hidden]) : ''}`), h('p', { class: 'note' }, t(f.schema.population))] : h('p', { class: 'note' }, t('Columns read: {list}', { list: f.headers.join(', ') || t('none') }))),
        h('div', {}, f.schema && f.schema.family !== 'inventory' && [h('div', { class: 'dates' }, dateField(f, 'start'), dateField(f, 'end')), h('p', { class: 'note' }, t('Period: {source}', { source: f.period.source }))],
          button(t('Remove'), () => { state.files = state.files.filter(x => x !== f); if (!state.files.length) state.sample = false; screen.draw(); }, 'link')),
        alerts.length > 0 && h('ul', { class: 'alerts' }, alerts.map(a => h('li', { class: a.level }, h('b', {}, t(LEVELS[a.level])), h('span', {}, t(a.text, a.vars))))));
    };
    // A folder dropped as a whole brings files that have nothing to do with Copilot: one line for all of them.
    // A name that looks like an export stays in the list with its error, because Microsoft may have changed its columns.
    const other = f => !f.schema && !schemas.some(s => s.pattern !== '^$' && new RegExp(s.pattern, 'i').test(f.name)), others = state.files.filter(other), kept = state.files.filter(f => !other(f));
    return [
      h('div', { class: 'intro' }, h('h2', {}, t('Your files and their checks')), h('div', { class: 'actions' }, openLibrary(), button(t('Add files'), pick, host ? '' : 'primary'), !host && button(t('Remove everything'), () => { state.files = []; state.sample = false; screen.draw(true); })), !state.sample && keepChoice(), localOnly()),
      h('section', { class: 'card' }, kept.length > 0 && h('ul', { class: 'files' }, kept.map(line)),
        others.length > 0 && h('details', { class: 'others', open: !kept.length }, h('summary', {}, others.length === 1 ? t('1 file set aside: not a Copilot export') : t('{n} files set aside: not Copilot exports', { n: others.length })), h('ul', {}, others.map(f => h('li', {}, f.name))),
          button(t('Remove them'), () => { state.files = kept; if (!kept.length) state.sample = false; screen.draw(); }, 'link'))),
      card(t('Recognized exports'), null, knownExports())
    ];
  }
};
