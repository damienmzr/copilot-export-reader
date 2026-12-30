// Overview: everything on one screen, in blocks of color. A block opens its tab.
import { t, tx, num } from '../i18n.js';
import { sum, groupBy, creditCategory, monthToDate, median, CATEGORIES, PUBLISHER_NAMES, isUsed } from '../reader.js';
import { h, config, state, schemas, fileOf, credits, people, periodText, activeRows, total, goTo, assigned, emptyForDomain } from '../base.js';
import { allAgents, isShared, agentsByUse, agentsByCredits, profileGroups, licenseGroups, personMark, appsOf, appMarks, useWords } from '../links.js';
import { mix, inkOn } from '../swarm.js';
import { bubbles, tiles, dots, calendar } from '../shapes.js';
import { figure, share, palette, visual, figuresOnly, drawingOf } from '../look.js';
import { fleet, fleetGroups, publisherImage } from './fleet.js';
import { elementFacts, elementGroups } from './platform.js';
import { KINDS_OF_ITEM } from '../platform.js';
import { kindImage } from '../icons.js';

// The environment with allocated capacity, else the one that consumes the most.
export function capacityOf(f) {
  const allocated = g => Math.max(0, ...f.rows.filter(r => r.environment === g.group).map(r => r.allocated || 0)), first = groupBy(f.rows, 'environment', ['prepaid', 'payg']).sort((a, b) => (allocated(b) > 0) - (allocated(a) > 0) || b.prepaid + b.payg - a.prepaid - a.payg)[0];
  const days = first ? monthToDate(f, first.group).map(p => ({ date: p.date, value: p.total, limit: p.allocated })) : [];
  return { environment: first?.group, days, used: days.at(-1)?.value ?? null, limit: days.at(-1)?.limit || null };
}
export const categoryShares = f => CATEGORIES.map(c => sum(f.rows.filter(r => creditCategory(r) === c), 'credits') / (total(f, 'credits') || 1) * 100);
const CATEGORY_WORDS = [tx('agents'), tx('automations'), tx('AI tools')];
export const categoryWord = i => t(CATEGORY_WORDS[i]);
export const appsPerPerson = f => { const n = new Map(); for (const a of appsOf(f.schema.id)) for (const r of a.rows) n.set(r, (n.get(r) || 0) + 1); return n.size ? median([...n.values()]) : null; };
export const reportedAgents = () => allAgents().filter(a => a.users != null);
// Agents used by several people, and by fewer. Not the same as “shared” in the admin center, which is about who may open the agent.
export const sharedAgents = () => reportedAgents().filter(isShared).length;
export const severalPeople = () => config.sharedAgentUsers === 2 ? [t('by several people'), t('by one person')] : [t('by {n} people or more', { n: config.sharedAgentUsers }), t('by fewer people')];

const white = '#ffffff', black = '#0b0f0d', sunny = c => c.toLowerCase() === '#ff7452' ? '#ffd24d' : mix(c, white, .5);
// Each block reads one export (type). A quiet one stays out when its export was not added. config.json sets which ones are shown, and their order.
export const BLOCKS = {
  rate: { title: tx('Active licenses'), type: 'copilot-users', tab: 'adoption', color: c => c.usage, read(f, back) {
    const n = activeRows(f).length, colors = [mix(back, white, .55), mix(back, white, .4), mix(back, white, .72), white], known = assigned();
    return { value: known ? n / known * 100 : n, format: known ? share : num, after: known ? t('{n} out of {total}', { n, total: known }) : t('active people'), shape: dots(profileGroups('copilot-users', colors)) };
  } },
  apps: { title: tx('Copilot by app'), type: 'copilot-users', tab: 'adoption', color: () => white, read: f => ({ value: appsPerPerson(f), after: t('apps per person, median'), shape: bubbles(appMarks('copilot-users')) }) },
  capacity: { title: tx('Capacity used'), type: 'pp-environments', tab: 'credits', color: c => sunny(c.credits), read(f) {
    const { days, used, limit } = capacityOf(f); return { value: limit ? used / limit * 100 : used, format: limit ? share : credits, after: limit ? t('{n} out of {total}', { n: Math.round(used), total: limit }) : t('credits this month'), shape: !figuresOnly() && calendar(days, { bare: true, color: black, line: black, limitName: t('allocated'), format: credits }) };
  } },
  licenses: { title: tx('Candidates for a license'), type: 'chat-users', tab: 'adoption', color: () => black, read() { const tones = palette(true), wanted = licenseGroups(tones.profiles[0], tones.usage).at(-1); return { value: wanted.count, after: t('{n} days or more', { n: config.regularDays }), ...(visual() ? { shape: dots([wanted], { bare: true }) } : { facts: profileGroups('chat-users', []).slice(2).map(g => [g.count, g.name]) }) }; } },
  credits: { title: tx('Copilot Studio credits'), type: 'pp-agents', tab: 'credits', color: c => c.credits, read(f, back) {
    const tones = [mix(config.colors.agents, white, .72), white, mix(back, white, .62)]; return { value: total(f, 'credits'), format: credits, legend: !figuresOnly() && [1, 0, 2].filter(i => categoryShares(f)[i] > 0).map(i => [tones[i], categoryWord(i)]), shape: tiles(agentsByCredits(a => tones[CATEGORIES.indexOf(a.category)] || white)) };
  } },
  agents: { title: tx('Agents'), type: 'agents-agents', or: 'registry-agents', tab: 'agents', color: c => c.agents, read(f, back) {
    const light = mix(back, white, .5); const n = sharedAgents(), all = reportedAgents().length, names = severalPeople(), registry = fleet(), used = all > 0 && [[white, `${num(n)} ${names[0]}`], [light, `${num(all - n)} ${names[1]}`]];
    if (registry) return { value: registry.all.length, after: t('in the registry'), facts: [...registry.publishers.filter(([id]) => id !== 'other').map(([id, list]) => [list.length, t(PUBLISHER_NAMES[id]), publisherImage(id)]), useWords() && [registry.all.filter(isUsed).length, useWords()[0]]], shape: all ? bubbles(agentsByUse(a => isShared(a) ? white : light)) : !visual() ? dots(fleetGroups(registry, 'publisher', () => white)) : dots([{ name: t('Agents'), color: white, count: registry.all.length, items: fleetGroups(registry, 'publisher').flatMap(g => g.items) }], { look: 'icon', bare: true, unit: tx('1 icon = {n} agents') }) };
    return { value: all, after: t('agents used'), legend: used, shape: bubbles(agentsByUse(a => isShared(a) ? white : light)) };
  } },
  cowork: { title: tx('Cowork tasks'), type: 'cowork-users', tab: 'cowork', color: () => white, read(f) {
    const sessions = fileOf('costs-sessions'), days = sessions ? groupBy(sessions.rows, 'date', ['cost']).map(d => ({ date: d.group, value: d.cost })).sort((a, b) => a.date < b.date ? -1 : 1) : [], color = palette().credits;
    return { value: total(f, 'tasks'), after: people(f.rows.filter(r => r.tasks > 0).length), legend: days.length > 0 && [[color, t('estimated cost per day')]], shape: days.length > 0 ? calendar(days, { color, format: v => num(v, 2) }) : dots([{ name: t('People'), color, count: f.rows.filter(r => r.tasks > 0).length, items: f.rows.filter(r => r.tasks > 0).sort((a, b) => b.tasks - a.tasks).map(r => ({ ...personMark(r), detail: t('{n} tasks', { n: r.tasks }) })) }], { bare: true }) };
  } },
  platform: { title: tx('Power Platform'), type: 'pp-inventory', tab: 'platform', color: () => white, quiet: true, read() {
    const facts = elementFacts(); return { value: facts.items.length, after: facts.environments.length === 1 ? t('in 1 environment') : t('in {n} environments', { n: facts.environments.length }), facts: facts.kinds.map(([id, list]) => [list.length, t(KINDS_OF_ITEM[id]), kindImage(id)]), shape: !visual() ? dots(elementGroups(facts, 'kind')) : dots([{ name: t('Elements'), color: white, count: facts.items.length, items: elementGroups(facts, 'kind').flatMap(g => g.items) }], { look: 'icon', bare: true, unit: tx('1 icon = {n} elements') }) };
  } }
};

function blockOf(id) {
  const { title, type, tab, color, read } = BLOCKS[id], f = fileOf(type) || (BLOCKS[id].or && fileOf(BLOCKS[id].or)), back = f ? color(config.colors) : white, ink = inkOn(back);
  if (!f) return h('div', { class: `block ${id} absent` }, h('h3', {}, t(title)), h('p', {}, emptyForDomain(type) || t('Export not added')), h('small', {}, t(schemas.find(s => s.id === type).title)));
  const r = read(f, back), open = () => goTo(tab);
  return h('div', { class: `block ${id}`, style: `--back:${back};--front:${ink}`, onclick: open }, h('h3', {}, h('button', { type: 'button', 'aria-label': `${t(title)}, ${periodText(f)}` }, t(title))),
    h('div', { class: 'line' }, figure(r.value, { format: r.format, after: r.after }), r.legend && h('p', { class: 'legend' }, r.legend.map(([c, name]) => h('span', {}, h('i', { style: `background:${c}` }), name)))),
    r.facts && h('p', { class: 'facts' }, r.facts.filter(Boolean).map(([n, name, icon]) => h('span', {}, icon && h('img', { src: icon, alt: '', width: 16, height: 16 }), h('b', {}, num(n)), ' ', name))),
    r.shape && drawingOf(r.shape, t(title), { ink, paper: back, alive: false, fill: true, plain: back !== white }));
}

export const overview = {
  id: 'overview', title: tx('Overview'),
  draw() { const chosen = config.tiles.filter(id => BLOCKS[id]), all = (chosen.length ? chosen : Object.keys(BLOCKS)).filter(id => !BLOCKS[id].quiet || fileOf(BLOCKS[id].type)); return h('div', { class: all.length === 8 ? 'mosaic eight' : 'mosaic' }, all.map(blockOf)); }
};
