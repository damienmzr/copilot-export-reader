// Clean tables for Excel, Power BI or another application.
import { t, tx } from '../i18n.js';
import { cleanTables, writeCsv } from '../reader.js';
import { h, state, rowCount, button, download, currentAlias } from '../base.js';

const CONTENT = {
  sources: tx('One export per row: type, period, checks. The source_id column links all the other tables.'),
  usage_people: tx('Copilot, Copilot Chat, Copilot Search and Cowork, per person.'),
  usage_apps: tx('Last activity per person and app.'),
  agents: tx('Agents report, per agent.'),
  agents_people: tx('Agents report and registry, per person.'),
  credits: tx('Every credit export, each with its source. Filter on type before any sum.')
};

export const exportView = {
  id: 'export', title: tx('Export'),
  draw() {
    const tables = Object.entries(cleanTables(state.files, { alias: currentAlias() })), save = (name, rows) => download(`${name}.csv`, writeCsv(rows));
    const saveAll = async () => { for (const [name, rows] of tables) if (rows.length) { save(name, rows); await new Promise(r => setTimeout(r, 300)); } };
    return [
      h('div', { class: 'intro' }, h('h2', {}, t('Clean tables for Power BI, Excel or an application')), h('p', {}, t('YYYY-MM-DD dates, decimal point, UTF-8.'), ' ', state.hideNames ? t('People are replaced with a number, valid for this session only.') : t('People are in clear text. Select “Hide names” before you share these files.')), h('div', { class: 'actions' }, button(t('Download everything'), saveAll, 'primary'))),
      h('section', { class: 'card' }, h('ul', { class: 'outputs' }, tables.map(([name, rows]) => h('li', {}, h('div', {}, h('h4', {}, `${name}.csv`), h('p', { class: 'note' }, `${t(CONTENT[name])} ${rowCount(rows.length)}.`)), rows.length ? button(t('Download'), () => save(name, rows)) : h('span', { class: 'note' }, t('empty'))))))
    ];
  }
};
