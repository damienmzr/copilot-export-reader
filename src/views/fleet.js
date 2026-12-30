// The agent registry in numbers: who publishes the agents, with which tool, in which state. A click on a line filters the table.
import { t, tx, num, percent, monthName, longDate } from '../i18n.js';
import { normalize, registryFacts, isUsed, ORIGINS, PUBLISHER_NAMES } from '../reader.js';
import { h, fileOf, personName, sources } from '../base.js';
import { allAgents, agentName, useWords } from '../links.js';
import { appImage, originColor, originImage, originLabel, personLabelled, publisherLabel, statusImage, withIcon } from '../icons.js';
import { chart, headline, visual } from '../look.js';
import { FADED } from '../swarm.js';
import { dots } from '../shapes.js';
import { openSheet, statusOf } from '../sheet.js';

const STATUS_COLORS = { available: '#0b7a5c', draft: '#ffd24d', 'not available': '#7d8884', 'not activated': '#ff7452' }, PUBLISHER_ORIGIN = { users: 'users', org: 'org', microsoft: 'microsoft', third: 'partner', other: 'org' };
export const publisherImage = id => originImage(PUBLISHER_ORIGIN[id]);
export const publisherColor = id => originColor(PUBLISHER_ORIGIN[id]);
export const fleet = () => { const f = fileOf('registry-agents'); return f && registryFacts(allAgents(), f.period.end); };
const statusColor = id => STATUS_COLORS[normalize(id)] || '#5a68d8';
const statusName = id => statusOf({ status: id }) || t('not specified');

// Every agent of the registry, one icon each, the same as in the list below. Faded: no use in the reports.
export function fleetGroups(facts, by, color = c => c) {
  const [groups, name, tone, image] = { publisher: [facts.publishers, id => t(PUBLISHER_NAMES[id]), publisherColor, publisherImage], tool: [facts.origins, id => t(ORIGINS[id]), originColor, originImage], status: [facts.statuses, statusName, statusColor, id => statusImage(statusColor(id))] }[by], words = useWords();
  return groups.map(([id, list]) => ({ name: name(id), color: color(tone(id)), icon: image(id), count: list.length, items: [...list].sort((a, b) => isUsed(b) - isUsed(a) || (b.responses || 0) - (a.responses || 0)).map(a => ({ name: agentName(a), icon: image(id), hollow: !!words && !isUsed(a), detail: a.responses ? t('{n} responses', { n: a.responses }) : words?.[isUsed(a) ? 0 : 1] || name(id), item: { type: 'agent', id: a.id } })) }));
}

// One block: a title and lines [label, agents]. `out`: what 100 % means.
export function split(title, lines, out, choose, { limit = 8, wide } = {}) {
  const kept = lines.filter(([, list]) => list.length), top = Math.max(1, ...kept.map(([, list]) => list.length)); if (!kept.length) return null;
  return h('section', { class: wide ? 'split wide' : 'split' }, h('h4', {}, title), h('ul', {}, kept.slice(0, limit).map(([label, list, name = label]) => h('li', {}, h('button', { type: 'button', onclick: () => choose(`${title}, ${name}`, list) },
    h('span', { class: 'label' }, label), h('b', {}, num(list.length)), h('small', {}, percent(list.length, out)), h('i', { style: `width:${list.length / top * 100}%` }))))));
}
export function monthly(title, months, choose) {
  const top = Math.max(1, ...months.map(m => m[1].length));
  return h('section', { class: 'split full' }, h('h4', {}, title), h('div', { class: 'months' }, months.map(([month, list]) => h('button', { type: 'button', disabled: !list.length, 'aria-label': `${monthName(month, 'long')}, ${num(list.length)}`, onclick: () => choose(`${title}, ${monthName(month, 'long')}`, list) }, h('b', {}, num(list.length)), h('i', { style: `height:${list.length / top * 100}%` }), h('small', {}, monthName(month))))));
}

export const fleetHeadline = facts => headline(facts.all.length, { after: t('agents in the registry') }, [
  ...facts.publishers.filter(([id]) => id !== 'other').map(([id, list]) => [list.length, t(PUBLISHER_NAMES[id]), { icon: publisherImage(id) }]), useWords() && [facts.all.filter(isUsed).length, useWords()[0]], [facts.recent.length, t('created in 30 days')]]);

export function fleetContent(facts, choose) {
  const { all, inHouse } = facts, words = useWords(), n = all.length, own = inHouse.length, by = who => ({ dots: ['', dots(fleetGroups(facts, who), { look: 'icon', unit: tx('1 icon = {n} agents') })] }), key = h('p', { class: 'legend' });
  const explain = who => key.replaceChildren(...(words || []).map((name, i) => h('span', {}, fleetGroups(facts, who).slice(0, 5).map(g => h('img', { src: g.icon, alt: '', width: 18, height: 18, style: i ? `opacity:${FADED}` : null })), name))); explain('publisher');
  const person = list => { const r = list[0].registry; return personName(r.owner || r.publisher, r.publisher); };
  return [
    // The bars below give the same three splits: the drawing is only for the visual level.
    visual() && chart(by, t('All agents'), { audiences: [['publisher', t('By publisher')], ['tool', t('By tool')], ['status', t('By status')]], open: openSheet, changed: explain }),
    visual() && words && key,
    h('div', { class: 'splits' },
      split(t('Published by'), facts.publishers.map(([id, list]) => [withIcon(publisherImage(id), t(PUBLISHER_NAMES[id])), list, t(PUBLISHER_NAMES[id])]), n, choose),
      split(t('Status'), facts.statuses.map(([id, list]) => [withIcon(statusImage(statusColor(id)), statusName(id)), list, statusName(id)]), n, choose),
      split(t('Created in-house, by tool'), facts.tools.map(([id, list]) => [id === 'unknown' ? t('not specified') : originLabel(id), list, t(ORIGINS[id])]), own, choose),
      split(t('Created in-house, follow-up'), [words && [words[0], inHouse.filter(isUsed)], words && [words[1], inHouse.filter(a => !isUsed(a))], [t('no owner'), facts.noOwner], [t('unchanged for 180 days'), facts.old], [t('open to others'), facts.opened]].filter(Boolean), own, choose),
      split(t('Abilities'), Object.entries({ text: t('Instructions'), code: t('Code interpreter'), images: t('Image creation'), actions: t('Actions'), files: t('OneDrive and SharePoint files'), uploads: t('Uploaded files'), connector: t('Copilot connector') }).map(([id, name]) => [name, facts.abilities[id]]).sort((a, b) => b[1].length - a[1].length), n, choose),
      split(t('Channels'), facts.channels.map(([name, list]) => [withIcon(name === 'SharePoint' ? originImage('sharepoint') : appImage(name === 'Copilot' ? 'Copilot app' : name), name), list, name]), n, choose),
      monthly(t('Created in-house, per month'), facts.months, choose),
      split(t('Owners, {n} in all', { n: facts.owners.length }), facts.owners.map(([, list]) => [personLabelled(person(list)), list, person(list)]), own, choose),
      split(t('Third-party publishers, {n} in all', { n: facts.thirdParties.length }), facts.thirdParties.map(([name, list]) => [publisherLabel(name, list), list, name]), facts.publishers.find(([id]) => id === 'third')?.[1].length, choose, { limit: 16, wide: true })),
    sources(fileOf('registry-agents')), h('p', { class: 'source' }, t('{n} rows in the export, an agent with two entries counts once. In-house: created by your users or published by your organization.', { n: fileOf('registry-agents').rows.length }))
  ];
}
