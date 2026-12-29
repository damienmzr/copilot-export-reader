// Clean tables for Excel, Power BI or another application.
import { t, tx, percent } from '../i18n.js';
import { cleanTables, writeCsv, indicators } from '../reader.js';
import { h, config, state, rowCount, button, download, currentAlias, credits, sourceText } from '../base.js';

const CONTENT = {
  sources: tx('One export per row: type, period, checks. The source_id column links all the other tables.'),
  usage_people: tx('Copilot, Copilot Chat, Copilot Search and Cowork, per person.'),
  usage_apps: tx('Last activity per person and app.'),
  agents: tx('Agents report, per agent.'),
  agents_people: tx('Agents report and registry, per person.'),
  agents_registry: tx('Agent registry, one row per entry, without the instructions.'),
  credits: tx('Every credit export, each with its source. Filter on type before any sum.')
};

// Eight numbers of the month, as a text to paste. Each one keeps its source.
function monthSummary() {
  const valueOf = i => i.unit === '%' ? percent(i.value, 100) : `${credits(i.value ?? 0)} ${t(i.unit)}`;
  return [t('Copilot, summary of the month'), ...indicators(state.files, { licenses: state.licenses, regularDays: config.regularDays, sharedAgentUsers: config.sharedAgentUsers }).map(i => 'value' in i
    ? `${t(i.title)}: ${valueOf(i)} (${t(i.detail.text, i.detail.vars).replace(/\.$/, '')}). ${t('Source: {source}', { source: sourceText(i.source) })}` : `${t(i.title)}: ${t('Export not added')}`)].join('\n');
}
async function copy(b, content) {
  const say = m => { const before = b.textContent; b.textContent = m; setTimeout(() => { b.textContent = before; }, 1800); };
  try { await navigator.clipboard.writeText(content); say(t('Copied')); }
  catch { const p = h('pre', { tabindex: 0 }, content); b.parentNode.after(p); getSelection().selectAllChildren(p); say(t('Selected, press Ctrl+C')); }
}

export const exportView = {
  id: 'export', title: tx('Export'),
  draw() {
    const tables = Object.entries(cleanTables(state.files, { alias: currentAlias() })), save = (name, rows) => download(`${name}.csv`, writeCsv(rows));
    const saveAll = async () => { for (const [name, rows] of tables) if (rows.length) { save(name, rows); await new Promise(r => setTimeout(r, 300)); } };
    return [
      h('div', { class: 'intro' }, h('h2', {}, t('Clean tables for Power BI, Excel or an application')), h('p', {}, t('YYYY-MM-DD dates, decimal point, UTF-8.'), ' ', state.hideNames ? t('People are replaced with a number, valid for this session only.') : t('People are in clear text. Select “Hide names” before you share these files.')), h('div', { class: 'actions' }, button(t('Download everything'), saveAll, 'primary'), button(t('Copy the summary of the month'), e => copy(e.target, monthSummary())), button(t('Print or save as PDF'), () => print()))),
      h('section', { class: 'card' }, h('ul', { class: 'outputs' }, tables.map(([name, rows]) => h('li', {}, h('div', {}, h('h4', {}, `${name}.csv`), h('p', { class: 'note' }, `${t(CONTENT[name])} ${rowCount(rows.length)}.`)), rows.length ? button(t('Download'), () => save(name, rows)) : h('span', { class: 'note' }, t('empty'))))))
    ];
  }
};
