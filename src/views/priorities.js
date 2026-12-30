// Priorities: what the exports show and nobody has to look for. One number, what it is out of, and the list behind it.
// Nothing is estimated. A line appears when its count is not zero, or when a share reaches the alert of config.json.
import { t, tx, num, shortDate } from '../i18n.js';
import { isUsed } from '../reader.js';
import { h, config, state, schemas, fileOf, credits, button, sources, activeRows, total, goTo, emptyForDomain, personName } from '../base.js';
import { allAgents, agentName, agentsByUse, agentsByCredits, licenseGroups, byOrigin, byCategory, platform, findPerson, elementName, typeName } from '../links.js';
import { agentImage, itemImage } from '../icons.js';
import { dots, tiles, bubbles, calendar } from '../shapes.js';
import { bars } from '../charts.js';
import { figure, share, palette, drawingOf, figuresOnly } from '../look.js';
import { openSheet } from '../sheet.js';
import { fleet } from './fleet.js';
import { elementFacts } from './platform.js';
import { capacityOf, reportedAgents } from './overview.js';

const isElement = a => 'connectors' in a, nameOfAny = a => isElement(a) ? elementName(a) : agentName(a), imageOfAny = a => isElement(a) ? itemImage(a) : agentImage(a);
const iconOf = (a, hollow) => isElement(a) ? { name: elementName(a), icon: itemImage(a), hollow, detail: typeName(a.type), item: { type: 'element', id: a.id } } : ({ name: agentName(a), icon: agentImage(a), hollow, detail: a.responses ? t('{n} responses', { n: a.responses }) : '', item: { type: 'agent', id: a.id } });
// The agents concerned, facing the others. Same icons as everywhere, faded for the others.
function facing(list, all, color) {
  if (figuresOnly()) return { names: true, list: list.map(a => ({ name: nameOfAny(a), value: a.responses || 0, icon: imageOfAny(a) })) };
  const kept = new Set(list), rest = all.filter(a => !kept.has(a)), byResponses = (a, b) => (b.responses || 0) - (a.responses || 0);
  return dots([{ name: t('concerned'), color, count: list.length, items: [...list].sort(byResponses).map(a => iconOf(a, false)) }, { name: t('the others'), color, count: rest.length, items: rest.sort(byResponses).map(a => iconOf(a, true)) }], { look: 'icon', unit: all.some(isElement) ? tx('1 icon = {n} elements') : tx('1 icon = {n} agents') });
}

// Each rule reads its exports (needs) and returns nothing when there is nothing to show.
export const RULES = {
  capacity: { title: tx('Allocated capacity'), needs: ['pp-environments'], read([f], tones) {
    const { environment, days, used, limit } = capacityOf(f); if (!limit || used / limit * 100 < config.alertShare) return null;
    const day = p => days.find(d => d.limit && d.value / d.limit * 100 >= p)?.date, full = day(100), alert = day(config.alertShare);
    return { value: used / limit * 100, format: share, after: t('{n} out of {total}', { n: Math.round(used), total: limit }), facts: [environment, full ? t('used up on {date}', { date: shortDate(full) }) : alert && t('{n}% reached on {date}', { n: config.alertShare, date: shortDate(alert) })], shape: calendar(days, { color: tones.credits, line: tones.limit, limitName: t('allocated'), format: credits }), go: [t('See the credits'), () => goTo('credits')] };
  } },
  spending: { title: tx('Spending limits to watch'), needs: ['costs-policies'], read([f], tones) {
    const near = f.rows.filter(r => (r.usedShare || 0) >= config.alertShare); if (!near.length) return null;
    return { value: near.length, after: t('out of {total}, at {n}% or more', { total: f.rows.length, n: config.alertShare }), body: bars([...f.rows].sort((a, b) => (b.usedShare || 0) - (a.usedShare || 0)).slice(0, 6).map(r => ({ name: r.policy, v: r.usedShare || 0, limit: r.limit })), [{ id: 'v', name: t('Share used'), color: tones.credits }], { max: 100, format: share, label: r => [share(r.v), h('small', {}, ' ', t('of {n}', { n: r.limit }))] }), go: [t('See the limits'), () => goTo('cowork')] };
  } },
  topCredits: { title: tx('Weight of the top three'), needs: ['pp-agents'], read([f], tones) {
    const list = allAgents().filter(a => a.credits > 0).sort((a, b) => b.credits - a.credits), sum3 = list.slice(0, 3).reduce((s, a) => s + a.credits, 0); if (list.length < 4) return null;
    return { value: sum3 / total(f, 'credits') * 100, format: share, after: t('of billed credits, 3 names out of {n}', { n: list.length }), facts: list.slice(0, 3).map(agentName), shape: tiles(agentsByCredits(byCategory(tones))), go: [t('See the credits'), () => goTo('credits')] };
  } },
  topAgent: { title: tx('Weight of the first agent'), needs: ['agents-agents'], read([f]) {
    const [first, ...rest] = reportedAgents().sort((a, b) => b.responses - a.responses), all = total(f, 'responses'); if (!rest.length || !all) return null;
    return { value: first.responses / all * 100, format: share, after: t('of responses'), facts: [agentName(first), t('{n} people', { n: first.users })], shape: bubbles(agentsByUse(byOrigin())), go: [t('Open its sheet'), () => openSheet({ type: 'agent', id: first.id })] };
  } },
  single: { title: tx('Agents used by one person'), needs: ['agents-agents'], read(_, tones) {
    const all = reportedAgents(), list = all.filter(a => a.users === 1); return { list, all, after: t('out of {total} used', { total: all.length }), color: tones.agents };
  } },
  noOwner: { title: tx('In-house agents without an owner'), needs: ['registry-agents'], read(_, tones) {
    const facts = fleet(), used = facts.noOwner.filter(isUsed).length; return { list: facts.noOwner, all: facts.inHouse, after: t('out of {total} created in-house', { total: facts.inHouse.length }), facts: [used > 0 && fileOf('agents-agents') && t('{n} of them used', { n: used })], color: tones.agents };
  } },
  unusedOpen: { title: tx('Shared, no use in the reports'), needs: ['registry-agents', 'agents-agents'], read(_, tones) {
    const facts = fleet(); return { list: facts.opened.filter(a => !isUsed(a)), all: facts.opened, after: t('out of {total} shared', { total: facts.opened.length }), color: tones.agents };
  } },
  oldUsed: { title: tx('Used, unchanged for 180 days'), needs: ['registry-agents', 'agents-agents'], read(_, tones) {
    const facts = fleet(), used = facts.inHouse.filter(isUsed); return { list: facts.old.filter(isUsed), all: used, after: t('out of {total} used, created in-house', { total: used.length }), color: tones.agents };
  } },
  stopped: { title: tx('Automations stopped'), needs: ['pp-inventory'], read(_, tones) {
    const flows = elementFacts().items.filter(x => x.kind === 'flow'); return { list: elementFacts().stopped.filter(x => x.kind === 'flow'), all: flows, after: t('out of {total} automations', { total: flows.length }), color: tones.credits };
  } },
  inDefault: { title: tx('In the default environment'), needs: ['pp-inventory'], read(_, tones) {
    const facts = elementFacts(), list = facts.environmentTypes.find(([id]) => id === 'default')?.[1] || [], many = kind => list.filter(x => x.kind === kind).length; return { list, all: facts.items, after: t('out of {total} elements', { total: facts.items.length }), facts: [many('flow') > 0 && t('Automations: {n}', { n: many('flow') }), many('app') > 0 && t('Apps: {n}', { n: many('app') }), many('agent') > 0 && t('Agents: {n}', { n: many('agent') })], color: tones.agents };
  } },
  elementsNoOwner: { title: tx('Elements without an owner'), needs: ['pp-inventory'], read(_, tones) {
    const facts = elementFacts(); return { list: facts.noOwner, all: facts.items, after: t('out of {total} elements', { total: facts.items.length }), color: tones.agents };
  } },
  requests: { title: tx('Close to the daily limit of requests'), needs: ['pp-requests-users'], read(_, tones) {
    const all = platform().callers.filter(c => c.limit), use = c => c.peak / c.limit * 100, near = all.filter(c => use(c) >= config.alertShare); if (!near.length) return null;
    return { value: near.length, after: t('people out of {total}, at {n}% or more', { total: all.length, n: config.alertShare }), body: bars([...all].sort((a, b) => use(b) - use(a)).slice(0, 6).map(c => ({ name: personName(c.user || c.id, c.user && findPerson(c.user)?.name), v: use(c), limit: num(c.limit) })), [{ id: 'v', name: t('Share used'), color: tones.credits }], { max: Math.max(100, ...all.map(use)), format: share, label: r => [share(r.v), h('small', {}, ' ', t('of {n}', { n: r.limit }))] }), go: [t('See the requests'), () => goTo('platform')] };
  } },
  licenses: { title: tx('Licenses without usage, and candidates'), needs: ['copilot-users', 'chat-users'], read([f], tones) {
    const idle = f.rows.length - activeRows(f).length, groups = licenseGroups(tones.profiles[0], tones.usage), wanted = groups.at(-1)?.count; if (!idle || !wanted) return null;
    return { value: idle, after: t('licensed, no usage'), facts: [t('{n} without a license, {days} days or more', { n: wanted, days: config.regularDays })], shape: dots(groups), go: [t('See the people'), () => goTo('users', { license: 'yes', profile: 'No usage' })] };
  } }
};

function ruleCard(id, tones) {
  const { title, needs, read } = RULES[id], files = needs.map(fileOf); if (files.some(f => !f?.rows.length)) return null;
  const r = read(files, tones); if (!r || (r.list && !r.list.length)) return null;
  const pick = r.list && isElement(r.list[0]) ? [t('See the list'), () => { state.pick = { name: t(title), elements: r.list }; goTo('platform'); }] : r.list && [r.list.length === 1 ? t('See the agent') : t('See the {n} agents', { n: r.list.length }), () => { state.pick = { name: t(title), agents: r.list }; goTo('agents'); }];
  return h('section', { class: `card rule rule-${id}` }, h('h3', {}, t(title)), figure(r.value ?? r.list.length, { format: r.format }), h('p', { class: 'rule-facts' }, h('b', {}, r.after), (r.facts || []).filter(Boolean).map(x => h('span', {}, x))),
    r.body || drawingOf(r.shape || facing(r.list, r.all, r.color), t(title), { open: openSheet }), h('div', { class: 'rule-foot' }, button(...(pick || r.go)), sources(...files)));
}

export const priorities = {
  id: 'priorities', title: tx('Priorities'),
  draw() {
    const tones = palette(), named = list => list.map(id => t(schemas.find(s => s.id === id).title)).join(' · '), cards = Object.keys(RULES).map(id => ruleCard(id, tones)).filter(Boolean), missing = [...new Set(Object.values(RULES).flatMap(r => r.needs))].filter(id => !fileOf(id)?.rows.length);
    return [h('div', { class: 'rules' }, cards.length ? cards : h('section', { class: 'card' }, h('h3', {}, t('Nothing to report')))),
      missing.some(id => emptyForDomain(id)) && h('p', { class: 'source' }, h('span', {}, t('Not checked for {domain}: {list}', { domain: state.domain, list: named(missing.filter(id => emptyForDomain(id))) }))),
      missing.some(id => !emptyForDomain(id)) && h('p', { class: 'source' }, h('span', {}, t('Not checked, export missing: {list}', { list: named(missing.filter(id => !emptyForDomain(id))) })))];
  }
};
