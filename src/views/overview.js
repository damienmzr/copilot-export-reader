// Overview: a few numbers, then the charts that explain them. The other tabs reuse these cards.
import { t, tx, num, percent, longDate } from '../i18n.js';
import { sum, groupBy, isActive, profileCounts, appColumns, appName, creditCategory, monthToDate, CATEGORIES } from '../reader.js';
import { h, config, state, fileOf, credits, people, periodText, sourceText, card, cardFor, tile, group } from '../base.js';
import { slices, bars, cumulative, columns, legend } from '../charts.js';

export const CATEGORY_COLORS = { [CATEGORIES[0]]: 'var(--agents)', [CATEGORIES[1]]: 'var(--credits)', [CATEGORIES[2]]: 'var(--gray)' };
export const activeRows = f => f.rows.filter(r => isActive(r, f.period));

// Each tile reads a single export. config.json sets which ones are shown, and their order.
export const TILES = {
  licensed: { title: tx('Active with a Copilot license'), type: 'copilot-users', color: 'var(--usage)', read: f => ({ value: num(activeRows(f).length), note: `${state.licenses ? t('out of {n} assigned licenses', { n: state.licenses }) : t('out of {n} rows, former licenses included', { n: f.rows.length })}, ${periodText(f)}` }) },
  unlicensed: { title: tx('Active in Copilot Chat, no license'), type: 'chat-users', color: 'var(--usage)', read: f => ({ value: num(activeRows(f).length), note: `${t('{n} prompts', { n: sum(f.rows, 'prompts') })}, ${periodText(f)}` }) },
  prompts: { title: tx('Prompts per active person'), type: 'copilot-users', color: 'var(--usage)', read: f => ({ value: num(sum(f.rows, 'prompts') / Math.max(1, activeRows(f).length)), note: `${t('{n} prompts with a license', { n: sum(f.rows, 'prompts') })}, ${periodText(f)}` }) },
  agentUsers: { title: tx('People using agents'), type: 'agents-users', color: 'var(--agents)', read: f => ({ value: num(f.rows.length), note: `${t('{n} responses received', { n: sum(f.rows, 'responses') })}, ${periodText(f)}` }) },
  studioCredits: { title: tx('Copilot Studio credits billed'), type: 'pp-agents', color: 'var(--credits)', read: f => ({ value: credits(sum(f.rows, 'credits')), note: `${t('agents and automations')}, ${periodText(f)}` }) },
  serviceCredits: { title: tx('Cowork and service credits'), type: 'costs-services', color: 'var(--credits)', read: f => ({ value: credits(sum(f.rows, 'credits')), note: `${t('Cost Management')}, ${periodText(f)}. ${t('Do not add to Copilot Studio')}` }) }
};
const tiles = () => config.tiles.filter(id => TILES[id]).map(id => {
  const { title, type, color, read } = TILES[id], f = fileOf(type);
  return tile({ title: t(title), color, ...(f ? read(f) : { missing: type }) });
});

export function regularity(type, title) {
  const { regularDays, frequentDays } = config, notes = [null, t('under {n} days', { n: regularDays }), t('{a} to {b} days', { a: regularDays, b: frequentDays - 1 }), t('{n} days or more', { n: frequentDays })];
  return cardFor(type, title, f => card(title, t('People by number of active days, {period}.', { period: periodText(f) }), slices(profileCounts(f, config).map((p, i) => ({ name: t(p.name), value: p.value, note: notes[i] })))));
}

export function appUsage(type, title) {
  return cardFor(type, title, f => {
    const n = activeRows(f).length, rows = appColumns(f.schema).map(c => ({ name: t(appName(c)), v: f.rows.filter(r => r[c.id] >= f.period.start && r[c.id] <= f.period.end).length })).sort((a, b) => b.v - a.v);
    return card(title, t('Share of the {n} active people, {period}. One person counts in every app they used.', { n, period: periodText(f) }), bars(rows, [{ id: 'v', name: t('People'), color: 'var(--usage)' }], { max: n, format: people, label: r => percent(r.v, n) }));
  });
}

// An agent can take several rows, one per feature and channel. Its category is the one that weighs the most.
export const billedItems = f => groupBy(f.rows, r => r.agentId || r.agent, ['credits', 'nonBilled']).map(g => {
  const rows = f.rows.filter(r => (r.agentId || r.agent) === g.group), weights = groupBy(rows, creditCategory, ['credits', 'nonBilled']).sort((a, b) => b.credits - a.credits || b.nonBilled - a.nonBilled);
  return { ...g, name: rows[0].agent || t('Unnamed'), environment: [...new Set(rows.map(r => r.environment).filter(Boolean))].join(', '), category: weights[0].group };
}).sort((a, b) => b.credits - a.credits);

export function topConsumers(limit = 7) {
  const title = t('Agents and automations that consume the most');
  return cardFor('pp-agents', title, f => {
    const total = sum(f.rows, 'credits'), rows = billedItems(f).filter(o => o.credits > 0).slice(0, limit).map(o => ({ name: o.name, v: o.credits, color: CATEGORY_COLORS[o.category] }));
    return card(title, t('Billed credits and share of the total, {period}.', { period: periodText(f) }), legend(CATEGORIES.map(c => ({ name: t(c), color: CATEGORY_COLORS[c] }))),
      bars(rows, [{ id: 'v', name: t('Credits'), color: 'var(--credits)' }], { format: credits, label: r => [credits(r.v), h('small', {}, ' ', percent(r.v, total))] }));
  });
}

export function capacity() {
  const title = t('Credits consumed and allocated capacity');
  return cardFor('pp-environments', title, f => {
    const total = g => g.prepaid + g.payg, allocated = g => Math.max(0, ...f.rows.filter(r => r.environment === g.group).map(r => r.allocated || 0));
    const first = groupBy(f.rows, 'environment', ['prepaid', 'payg']).sort((a, b) => (allocated(b) > 0) - (allocated(a) > 0) || total(b) - total(a))[0], points = first ? monthToDate(f, first.group) : [];
    if (!points.length) return card(title, null, h('p', { class: 'note' }, t('No day with consumption in this export.')));
    return card(title, t('Environment “{name}”, total since {date}.', { name: first.group, date: longDate(points[0].date) }), cumulative(points, t('Consumed'), t('Allocated')));
  });
}

export function topAgents(limit = 7) {
  const title = t('Most used agents');
  return cardFor('agents-agents', title, f => card(title, t('Active people, {period}. Do not add them up: one person counts on every agent.', { period: periodText(f) }),
    bars(f.rows.map(r => ({ name: r.agent || t('Unnamed'), a: r.activeLicensed || 0, b: r.activeUnlicensed || 0 })).sort((x, y) => y.a + y.b - x.a - x.b).slice(0, limit), [{ id: 'a', name: t('With a license'), color: 'var(--agents)' }, { id: 'b', name: t('Without a license'), color: 'var(--agents-light)' }])));
}

export function costPerDay() {
  const title = t('Cowork, estimated cost per day');
  return cardFor('costs-sessions', title, f => card(title, sourceText(f), columns(groupBy(f.rows, 'date', ['cost']).map(d => ({ date: d.group, cost: d.cost })).sort((a, b) => a.date < b.date ? -1 : 1), [{ id: 'cost', name: t('Estimated cost'), color: 'var(--credits)' }])));
}

export const overview = {
  id: 'overview', title: tx('Overview'),
  draw: () => [
    group('tiles', tiles()),
    group('pair', group('stack', regularity('copilot-users', t('Regularity, with a license')), regularity('chat-users', t('Regularity, without a license'))), appUsage('copilot-users', t('Copilot by app'))),
    group('pair', capacity(), topConsumers()),
    group('pair', topAgents(), costPerDay())
  ]
};
