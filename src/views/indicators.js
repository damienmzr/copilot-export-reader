// The eight indicators of the month, each with its source and the decision it calls for.
import { t, tx, percent } from '../i18n.js';
import { indicators } from '../reader.js';
import { h, config, state, credits, sourceText, button, missingExport } from '../base.js';
import { bars } from '../charts.js';
import { CATEGORY_COLORS } from './overview.js';

const GROUPS = [[tx('Who uses Copilot'), ['active', 'regularity', 'unused', 'candidates']], [tx('Which agents are used'), ['shared']], [tx('Where credits go'), ['studio-credits', 'service-credits', 'concentration']]];
const valueText = i => i.unit === '%' ? percent(i.value, 100) : credits(i.value ?? 0), detailText = i => t(i.detail.text, i.detail.vars);

const summary = list => [t('Copilot, summary of the month'), ...list.map(i => 'value' in i
  ? `${t(i.title)}: ${valueText(i)}${i.unit === '%' ? '' : ' ' + t(i.unit)} (${detailText(i).replace(/\.$/, '')}). ${t('Source: {source}', { source: sourceText(i.source) })}`
  : `${t(i.title)}: ${t('Export not added')}`)].join('\n');

async function copy(b, content) {
  const say = m => { const before = b.textContent; b.textContent = m; setTimeout(() => { b.textContent = before; }, 1800); };
  try { await navigator.clipboard.writeText(content); say(t('Copied')); }
  catch { const p = h('pre', { tabindex: 0 }, content); b.parentNode.after(p); getSelection().selectAllChildren(p); say(t('Selected, press Ctrl+C')); }
}

export const indicatorsView = {
  id: 'indicators', title: tx('Indicators'),
  draw() {
    const list = indicators(state.files, { licenses: state.licenses, regularDays: config.regularDays, sharedAgentUsers: config.sharedAgentUsers });
    const line = i => h('li', {}, h('h4', {}, t(i.title)),
      'value' in i ? h('p', { class: 'figure' }, valueText(i), i.unit !== '%' && h('small', {}, t(i.unit))) : h('p', { class: 'figure missing' }, t(i.missing || tx('Export not added'))),
      h('div', {}, 'value' in i ? [h('p', {}, detailText(i)), i.parts && bars(i.parts.map(p => ({ name: t(p.name), v: p.value, color: CATEGORY_COLORS[p.name] })), [{ id: 'v', name: t('Billed credits'), color: 'var(--credits)' }], { format: credits }), h('p', { class: 'advice' }, t(i.advice)), h('p', { class: 'note' }, sourceText(i.source))] : missingExport(i.type)));
    return [
      h('div', { class: 'intro' }, h('h2', {}, t('Eight indicators, one appointment a month')), h('p', {}, t('Each one comes from a single export. None of them mixes two sources.')),
        h('div', { class: 'actions' }, button(t('Copy the summary'), e => copy(e.target, summary(list)), 'primary'), button(t('Print or save as PDF'), () => print()))),
      GROUPS.map(([title, ids]) => h('section', { class: 'card' }, h('h3', {}, t(title)), h('ol', { class: 'indicators' }, list.filter(i => ids.includes(i.id)).map(line))))
    ];
  }
};
