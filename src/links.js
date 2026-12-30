// What the exports have in common: people, agents and apps, with their links. Computed once per set of files.
import { t, tx, num } from './i18n.js';
import { agentsTable, peopleTable, appColumns, appName, profile, profileCounts, isActive, isUsed, normalize, HARNESSES, ORIGINS } from './reader.js';
import { config, fileOf, personName, credits, once } from './base.js';
import { platformTable, ITEM_TYPES, ITEM_STATUSES, ENVIRONMENT_TYPES } from './platform.js';
import { appImage, appColor, agentImage, originColor, itemImage, itemColor, environmentImage, withIcon } from './icons.js';
import { categoryColor } from './look.js';
import { mix } from './swarm.js';

export const everyone = once(peopleTable);
export const allAgents = once(agentsTable);
export const findPerson = user => everyone().rows.find(p => p.user.toLowerCase() === String(user).toLowerCase());
export const findAgent = id => allAgents().find(a => a.id === id || a.id === `credits:${id}` || a.details.some(r => (r.agentId || r.agent) === id));

// Power Platform: the elements of the inventory and their environments. An agent has the same ID there and in the credit reports.
export const platform = once(platformTable);
export const findElement = id => platform().items.find(x => x.id === String(id).toLowerCase());
export const findEnvironment = id => platform().environments.find(e => e.id === String(id).toLowerCase());
const idsOfAgent = a => [a.registry?.botId, ...a.details.map(r => r.agentId), a.id.replace(/^\w+:/, '')].filter(Boolean).map(x => x.toLowerCase());
export const elementsOf = a => { const ids = new Set(idsOfAgent(a)); return platform().items.filter(x => ids.has(x.id)); };
export const agentOf = x => x.kind === 'agent' || x.credits != null ? allAgents().find(a => idsOfAgent(a).includes(x.id)) : null;
export const elementName = x => x.name || t('Unnamed');
export const environmentName = e => e?.name || t('Without an environment');
export const typeName = type => t(ITEM_TYPES[normalize(type)] || type || tx('not specified'));
export const itemStatus = status => t(ITEM_STATUSES[normalize(status)] || status || tx('not specified'));
export const environmentKind = type => t(ENVIRONMENT_TYPES[normalize(type)] || type || tx('not specified'));
export const environmentLabel = e => withIcon(environmentImage(e?.type), environmentName(e));
export const elementLabel = (x, name = elementName(x)) => withIcon(itemImage(x), name);
export const gigabytes = mb => mb / 1024;
export const storedIn = e => e.storage && ['database', 'file', 'log'].reduce((s, k) => s + (e.storage[k] || 0), 0);
export const elementOwner = x => x.owner ? personName(x.user || x.owner, x.owner) : null;
export const elementMark = (x, detail = '') => ({ name: elementName(x), value: 1, icon: itemImage(x), color: itemColor(x.kind), detail, item: { type: 'element', id: x.id } });

export const isShared = a => (a.users ?? a.people.length) >= config.sharedAgentUsers;
export const agentName = a => a.name || t('Unnamed');
const peopleText = n => n === 1 ? t('1 person') : t('{n} people', { n });

// ---------- what a drawing needs
// A light tint, or a dark one on black, so that the icons stay readable. Bars use the full color.
const tint = (color, dark, light = .82) => dark ? mix(mix(color, '#ffffff', .2), '#0b0f0d', .5) : mix(color, '#ffffff', light);
const agentMark = (a, value, detail, color) => ({ name: agentName(a), value, detail, color, icon: agentImage(a), badge: true, item: { type: 'agent', id: a.id } });
export const byOrigin = dark => a => tint(originColor(a.origin), dark);
// What each view of the agents measures. Credits: billed or not, agents only.
const MEASURES = { responses: a => a.responses, people: a => a.users, credits: a => a.kind === 'agent' ? (a.credits || 0) + (a.nonBilled || 0) : 0 }, measuredBy = what => allAgents().filter(a => MEASURES[what](a) > 0);
export const harnessCounts = what => ['copilot', 'standard'].map(x => [x, measuredBy(what).filter(a => a.harness === x).length]).filter(x => x[1]);
export const creditOnlyAgents = () => allAgents().filter(a => a.origin === 'studio' && a.users == null && a.details.length).length;
export const originCounts = what => { const list = measuredBy(what); return ['studio', 'builder', 'sharepoint', 'foundry', 'microsoft', 'partner', 'org', 'unknown'].map(o => [o, list.filter(a => a.origin === o).length]).filter(x => x[1]); };
const drawnAgents = (keep, what, detail, color) => measuredBy(what).filter(a => (!keep || a.origin === keep || a.harness === keep)).map(a => ({ ...agentMark(a, Math.round(MEASURES[what](a)) || 1, detail(a), color(a)), strong: originColor(a.origin), badge: false }));
export const agentsByUse = (color, keep) => drawnAgents(keep, 'responses', a => [t('{n} responses', { n: a.responses }), peopleText(a.users), a.harness && t(HARNESSES[a.harness])].filter(Boolean).join(', '), color);
export const agentsByPeople = (color, keep) => drawnAgents(keep, 'people', a => peopleText(a.users), color);
export const agentsByMeasure = (color, keep) => drawnAgents(keep, 'credits', a => [t('{n} credits measured', { n: num(MEASURES.credits(a)) }), t('{n} billed', { n: num(a.credits) }), a.harness && t(HARNESSES[a.harness])].filter(Boolean).join(', '), color);
export const agentsByCredits = color => allAgents().filter(a => a.credits > 0).map(a => agentMark(a, Math.round(a.credits), t('{n} credits', { n: num(a.credits) }), color(a)));
// Without the Agents report, nobody knows which agents were used: only which ones have credits. Without both, nothing is said.
export const useWords = () => fileOf('agents-agents') ? [fileOf('pp-agents') || fileOf('pp-users') ? t('used or billed') : t('used'), t('no use')] : fileOf('pp-agents') || fileOf('pp-users') ? [t('with credits'), t('without credits')] : null;
export const byCategory = tones => a => categoryColor(a.category, tones);

// People who used each app at least once in the period. The export has one date per app: it counts people, not volume.
const inWindow = (f, date) => !!date && date >= f.period.start && date <= f.period.end;
export function appsOf(type) {
  const f = fileOf(type); if (!f) return [];
  return appColumns(f.schema).map(c => ({ name: appName(c), rows: f.rows.filter(r => inWindow(f, r[c.id])) })).filter(a => a.rows.length).sort((a, b) => b.rows.length - a.rows.length);
}
export const appMarks = (type, dark = false) => appsOf(type).map(a => ({ name: t(a.name), value: a.rows.length, detail: peopleText(a.rows.length), color: tint(appColor(a.name), dark, a.name === 'Copilot app' ? .92 : .82), strong: appColor(a.name), icon: appImage(a.name), item: { type: 'app', id: a.name } }));

const daysText = n => n === 1 ? t('1 active day') : t('{n} active days', { n: n || 0 });
export const personMark = p => ({ figure: 'person', name: personName(p.user, p.name), detail: daysText(p.activeDays), item: { type: 'person', id: p.user } });
// The four profiles, one dot per person.
export function profileGroups(type, colors) {
  const f = fileOf(type); if (!f) return [];
  const rows = [...f.rows].sort((a, b) => (b.activeDays || 0) - (a.activeDays || 0));
  return profileCounts(f, config).map((c, i) => ({ name: t(c.name), count: c.value, color: colors[i], hollow: i === 0, items: rows.filter(r => profile({ ...r, active: isActive(r, f.period) }, config) === c.name).map(personMark) }));
}
// Licenses without usage, facing the people who could use one.
export function licenseGroups(idle, wanted) {
  const [none] = profileGroups('copilot-users', Array(4).fill(idle)), chat = profileGroups('chat-users', Array(4).fill(wanted)).slice(2);
  return [none && { ...none, name: t('Licensed, no usage') }, chat.length && { name: t('No license, {n} days or more', { n: config.regularDays }), count: chat[0].count + chat[1].count, color: wanted, items: [...chat[1].items, ...chat[0].items] }].filter(Boolean);
}
export const creditText = n => t('{n} credits', { n: credits(n || 0) });
