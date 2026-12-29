// Why two reports do not give the same number.
import { t, tx, shortDate } from '../i18n.js';
import { compareReports, addDays, daysBetween } from '../reader.js';
import { h, state, credits, periodText, sourceText, card } from '../base.js';
import { legend } from '../charts.js';

const FAMILIES = [{ id: 'usage', name: tx('Usage'), color: 'var(--usage)' }, { id: 'agents', name: tx('Agents'), color: 'var(--agents)' }, { id: 'credits', name: tx('Credits'), color: 'var(--credits)' }];
const ADVICE = {
  'Active people': tx('To follow adoption: the Copilot report, always over 28 days. The others answer another question.'),
  Exchanges: tx('A prompt is sent by a person, a response is produced by an agent. Follow either one over time, without comparing them.'),
  'Sessions and tasks': tx('A session groups several exchanges, a task is a job given to Cowork. Keep tasks for usage and sessions for cost.'),
  'Active agents': tx('To know which agents are used: the Agents report. To know which ones cost: the Power Platform export.'),
  Credits: tx('For agents and automations: Power Platform. For Cowork and apps: Cost Management. For money: your Microsoft invoices.')
};
function comment({ measures }) {
  if (measures.length === 1) return t('Only one export covers this so far. Add another one to see the gap.');
  const values = new Set(measures.map(m => Math.round(m.value))).size, periods = new Set(measures.map(m => `${m.file.period.start}${m.file.period.end}`)).size;
  return `${t('{n} measures, {values} different value(s). Read what each one counts.', { n: measures.length, values })} ${periods > 1 ? t('The exports also cover {n} different periods.', { n: periods }) : ''}`;
}

// One bar per file on a shared date axis. Dashed: the period is not written in the file.
function timeline(files) {
  const start = files.map(f => f.period.start).sort()[0], end = files.map(f => f.period.end).sort().at(-1), days = daysBetween(start, end) + 1, x = d => daysBetween(start, d) / days * 100, marks = [];
  for (let i = 0; i < days; i += Math.max(1, Math.ceil(days / (innerWidth < 760 ? 3 : 5)))) marks.push(addDays(start, i));
  const lane = f => {
    const color = FAMILIES.find(k => k.id === f.schema.family).color, width = (daysBetween(f.period.start, f.period.end) + 1) / days * 100;
    return h('div', { class: 'lane' }, h('span', {}, t(f.schema.title)), h('div', { class: 'axis' }, marks.map(d => h('u', { style: `left:${x(d)}%` })),
      h('b', { tabindex: 0, class: f.period.certain ? '' : 'unsure', style: `--c:${color};left:${x(f.period.start)}%;width:${width}%`, tip: `${t(f.schema.title)}\n${periodText(f)}\n${t('Period: {source}', { source: f.period.source })}` })));
  };
  return h('div', {}, legend(FAMILIES.map(f => ({ ...f, name: t(f.name) }))), h('div', { class: 'timeline' },
    h('div', { class: 'lane' }, h('span'), h('div', { class: 'axis' }, marks.map((d, i) => h('em', { style: `left:${x(d)}%${i ? '' : ';transform:none'}` }, shortDate(d))))), files.map(lane)));
}

export const compare = {
  id: 'compare', title: tx('Compare'),
  draw() {
    const files = state.files.filter(f => f.schema && f.period.start && f.schema.family !== 'inventory');
    return [
      h('div', { class: 'intro' }, h('h2', {}, t('Why your numbers do not match')), h('p', {}, t('Two reports give the same number only if they count the same thing, for the same people, on the same days.'))),
      h('div', { class: 'topics' }, compareReports(state.files).map(x => card(t(x.topic), comment(x), h('ul', { class: 'measures' }, x.measures.map(m => h('li', {}, h('strong', {}, credits(m.value)), h('span', {}, t(m.what)), h('small', {}, sourceText(m.file))))), h('p', { class: 'advice' }, t(ADVICE[x.topic]))))),
      card(t('Different periods'), t('One bar per file. Dashed: the period is not written in the file, correct it in Files.'), files.length ? timeline(files) : h('p', { class: 'note' }, t('No known period so far.')))
    ];
  }
};
