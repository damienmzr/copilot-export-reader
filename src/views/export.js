// One Excel workbook with everything linked, and clean tables for Power BI or another application.
import { t, tx, num, percent } from '../i18n.js';
import { cleanTables, writeCsv, indicators } from '../reader.js';
import { workbookSheets, buildWorkbook } from '../workbook.js';
import { h, config, state, rowCount, button, download, currentAlias, credits, sourceText, countedFiles, assigned, emptyForDomain } from '../base.js';
import { platformTables } from '../platform.js';

const CONTENT = {
  sources: tx('One export per row: type, period, checks. The source_id column links all the other tables.'),
  usage_people: tx('Copilot, Copilot Chat, Copilot Search and Cowork, per person.'),
  usage_apps: tx('Last activity per person and app.'),
  agents: tx('Agents report, per agent.'),
  agents_people: tx('Agents report and registry, per person.'),
  agents_registry: tx('Agent registry, one row per entry, without the instructions.'),
  credits: tx('Every credit export, each with its source. Filter on type before any sum.'),
  platform_items: tx('Power Platform inventory: agents, apps, flows and sites, with their environment.'),
  platform_environments: tx('One row per environment: elements, credits, storage and requests, each in its column.')
};

// Eight numbers of the month, as a text to paste. Each one keeps its source.
function monthSummary() {
  const valueOf = i => i.unit === '%' ? percent(i.value, 100) : `${credits(i.value ?? 0)} ${t(i.unit)}`;
  return [t('Copilot, summary of the month'), state.domain, ...indicators(countedFiles(), { licenses: assigned(), regularDays: config.regularDays, sharedAgentUsers: config.sharedAgentUsers }).map(i => 'value' in i
    ? `${t(i.title)}: ${valueOf(i)} (${t(i.detail.text, i.detail.vars).replace(/\.$/, '')}). ${t('Source: {source}', { source: sourceText(i.source) })}` : `${t(i.title)}: ${(i.type && emptyForDomain(i.type)) || t('Export not added')}`)].filter(Boolean).join('\n');
}
async function copy(b, content) {
  const say = m => { const before = b.textContent; b.textContent = m; setTimeout(() => { b.textContent = before; }, 1800); };
  try { await navigator.clipboard.writeText(content); say(t('Copied')); }
  catch { const p = h('pre', { tabindex: 0 }, content); b.parentNode.after(p); getSelection().selectAllChildren(p); say(t('Selected, press Ctrl+C')); }
}

export const exportView = {
  id: 'export', title: tx('Export'),
  draw() {
    const tables = Object.entries({ ...cleanTables(countedFiles(), { alias: currentAlias() }), ...platformTables(countedFiles(), { alias: currentAlias() }) }), save = (name, rows) => download(`${[name, state.domain].filter(Boolean).join('-')}.csv`, writeCsv(rows));
    const saveAll = async () => { for (const [name, rows] of tables) if (rows.length) { save(name, rows); await new Promise(r => setTimeout(r, 300)); } };
    const sheets = workbookSheets(), saved = h('p', { class: 'note', role: 'status' }), saveWorkbook = async e => {
      const b = e.target; b.disabled = true;
      try { const { name, bytes } = await buildWorkbook(sheets); download(name, bytes, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); saved.textContent = t('Downloaded: {file}', { file: name }); }
      catch { saved.textContent = t('This browser cannot create the workbook. Update it, or use the tables below.'); }
      b.disabled = false;
    };
    return [
      h('div', { class: 'intro' }, h('h2', {}, t('Take your numbers with you')), h('p', {}, state.hideNames ? t('People are replaced with a number, valid for this session only.') : t('People are in clear text. Select “Hide names” before you share these files.')), h('div', { class: 'actions' }, button(t('Copy the summary of the month'), e => copy(e.target, monthSummary())), button(t('Print or save as PDF'), () => print()))),
      sheets.length > 0 && h('section', { class: 'card' }, h('h3', {}, t('One Excel workbook')), h('p', { class: 'note' }, t('Your exports linked together: one table per sheet, ready to filter.')),
        h('ul', { class: 'sheets' }, sheets.map(s => h('li', {}, h('span', {}, s.name), h('b', {}, num(s.rows.length))))), h('div', { class: 'actions' }, button(t('Download the Excel workbook'), saveWorkbook, 'primary')), saved),
      h('section', { class: 'card' }, h('h3', {}, t('Tables for Power BI or an application')), h('p', { class: 'note' }, t('CSV files. YYYY-MM-DD dates, decimal point, UTF-8.')), h('div', { class: 'actions' }, button(t('Download everything'), saveAll)), h('ul', { class: 'outputs' }, tables.map(([name, rows]) => h('li', {}, h('div', {}, h('h4', {}, `${name}.csv`), h('p', { class: 'note' }, `${t(CONTENT[name])} ${rowCount(rows.length)}.`)), rows.length ? button(t('Download'), () => save(name, rows)) : h('span', { class: 'note' }, t('empty'))))))
    ];
  }
};
