// Power Platform: the environments, what they hold and what they consume, then every automation, app and agent.
import { t, tx, num, percent, longDate } from '../i18n.js';
import { normalize } from '../reader.js';
import { h, state, fileOf, credits, personName, card, table, button, sources, missingExport, rowCount, once, everyFile } from '../base.js';
import { platform, findPerson, elementName, elementOwner, elementMark, elementLabel, environmentName, environmentKind, environmentLabel, typeName, itemStatus, gigabytes, storedIn } from '../links.js';
import { platformFacts, KINDS_OF_ITEM } from '../platform.js';
import { unplaced } from '../domain.js';
import { environmentColor, environmentImage, itemColor, itemImage, kindImage, personLabelled, withIcon } from '../icons.js';
import { chart, headline, palette, share, small, threeShapes, visual } from '../look.js';
import { mix } from '../swarm.js';
import { calendar, dots } from '../shapes.js';
import { openSheet } from '../sheet.js';
import { split, monthly } from './fleet.js';

export const elementFacts = () => { const f = fileOf('pp-inventory'); return f && platformFacts(platform(), f.period.end); };
const REQUESTS = ['pp-requests-users', 'pp-requests-services', 'pp-requests-flows'];
const leftOut = once(unplaced, everyFile);

const placeOf = x => environmentName(x.environment), detailOf = x => [typeName(x.type), placeOf(x), x.status && itemStatus(x.status)].filter(Boolean).join(', ');
// Past seven groups, the others go together: a drawing with forty columns says nothing.
const folded = groups => groups.length <= 8 ? groups : [...groups.slice(0, 7), [null, groups.slice(7).flatMap(([, list]) => list)]];
export function elementGroups(facts, by, color = c => c) {
  const name = { type: typeName, place: id => environmentName(facts.environments.find(e => e.id === id)), status: itemStatus, kind: id => t(KINDS_OF_ITEM[id]) }[by], groups = { type: facts.types, place: facts.places, status: facts.statuses, kind: facts.kinds }[by];
  return folded(groups).map(([id, list]) => ({ name: id === null ? t('Others') : name(id), color: color(itemColor(list[0].kind)), icon: ['type', 'kind'].includes(by) && id !== null ? itemImage(list[0]) : null, count: list.length, items: [...list].sort((a, b) => a.kind.localeCompare(b.kind)).map(x => elementMark(x, detailOf(x))) }));
}
export const elementHeadline = facts => headline(facts.items.length, { after: t('elements in the inventory') }, [
  ...facts.kinds.map(([id, list]) => [list.length, t(KINDS_OF_ITEM[id]), { icon: kindImage(id) }]), [facts.environments.length, t('Environments'), { icon: environmentImage() }], facts.recent.length > 0 && [facts.recent.length, t('created in 30 days')], facts.stopped.length > 0 && [facts.stopped.length, t('stopped')]]);

function inventoryContent(facts, choose) {
  const n = facts.items.length, by = who => ({ dots: ['', dots(elementGroups(facts, who), { look: 'icon', unit: tx('1 icon = {n} elements') })] }), place = id => facts.environments.find(e => e.id === id), owner = list => personName(list[0].user || list[0].owner, list[0].owner);
  const inDefault = facts.environmentTypes.find(([id]) => id === 'default')?.[1] || [], paid = facts.items.filter(x => x.credits > 0);
  return [
    visual() && chart(by, t('Inventory'), { audiences: [['type', t('By type')], ['place', t('By environment')], ['status', t('By status')]], open: openSheet }),
    visual() && h('p', { class: 'legend' }, facts.kinds.map(([id]) => h('span', {}, h('img', { src: kindImage(id), alt: '', width: 18, height: 18 }), t(KINDS_OF_ITEM[id])))),
    h('div', { class: 'splits' },
      split(t('Type'), facts.types.map(([id, list]) => [withIcon(itemImage(list[0]), typeName(id)), list, typeName(id)]), n, choose),
      split(t('Environment'), facts.places.map(([id, list]) => [environmentLabel(place(id)), list, environmentName(place(id))]), n, choose),
      split(t('Follow-up'), [[t('stopped'), facts.stopped], [t('no owner'), facts.noOwner], [t('unchanged for 180 days'), facts.old], [t('in the default environment'), inDefault], [t('with billed credits'), paid]], n, choose),
      split(t('Status'), facts.statuses.map(([id, list]) => [itemStatus(id), list]), n, choose),
      split(t('Environment type'), facts.environmentTypes.map(([id, list]) => [environmentKind(id), list]), n, choose),
      split(t('Managed environment'), facts.managed.map(([id, list]) => [{ yes: t('Yes'), no: t('No'), unknown: t('not specified') }[id], list]), n, choose),
      monthly(t('Created, per month'), facts.months, choose),
      split(t('Connectors, {n} in all', { n: facts.connectors.length }), facts.connectors.map(([name, list]) => [name, list]), n, choose),
      split(t('Owners, {n} in all', { n: facts.owners.length }), facts.owners.map(([, list]) => [personLabelled(owner(list)), list, owner(list)]), n, choose),
      facts.groups.length > 1 && split(t('Environment group'), facts.groups.map(([id, list]) => [id === 'none' ? t('No group') : id, list]), n, choose),
      facts.regions.length > 1 && split(t('Region'), facts.regions, n, choose)),
    sources(fileOf('pp-inventory')), state.domain && leftOut() > 0 && h('p', { class: 'source' }, t('Elements without a known domain, left out: {n}. The inventory gives a name, not an address.', { n: leftOut() }))
  ];
}

function environmentsCard(list) {
  const has = field => list.some(e => e[field] != null), stored = list.some(e => storedIn(e) > 0), count = (e, kind) => e.items.filter(x => x.kind === kind).length || null, tones = palette();
  const MEASURED = { items: e => e.items.length, credits: e => Math.round(e.credits || 0), storage: e => Math.round(storedIn(e) || 0), requests: e => e.requests || 0 }, TEXT = { items: n => t('{n} elements', { n }), credits: n => t('{n} credits', { n: num(n) }), storage: n => t('{n} GB', { n: num(gigabytes(n), 2) }), requests: n => t('{n} requests', { n: num(n) }) };
  const marks = what => list.map(e => { const value = MEASURED[what](e), color = environmentColor(e.type); return { name: environmentName(e), value, detail: [TEXT[what](value), environmentKind(e.type)].join(', '), color: mix(color, '#ffffff', .82), strong: color, icon: environmentImage(e.type), item: { type: 'environment', id: e.id } }; });
  const audiences = [has('type') && ['items', t('By elements')], has('credits') && ['credits', t('By credits')], stored && ['storage', t('By storage, in MB')], has('requests') && ['requests', t('By requests')]].filter(Boolean);
  return card(t('Environments'), null, audiences.length > 0 && chart(what => threeShapes(marks(what)), t('Environments'), { audiences, open: openSheet, tall: true, tabled: true }),
    table('environments', list, [
      { title: t('Name'), get: environmentName, show: (_, e) => environmentLabel(e) }, has('type') && { title: t('Type'), get: e => e.type && environmentKind(e.type) }, has('managed') && { title: t('Managed'), get: e => e.managed == null ? null : e.managed ? t('Yes') : t('No') }, has('group') && { title: t('Group'), get: e => e.group },
      ...Object.entries(KINDS_OF_ITEM).filter(([k]) => list.some(e => count(e, k))).map(([k, name]) => ({ title: t(name), num: 1, get: e => count(e, k) })), { title: t('Elements'), num: 1, main: 1, get: e => e.items.length || null },
      has('credits') && { title: t('Credits'), num: 1, get: e => e.credits, show: credits }, has('storage') && { title: t('Storage, GB'), num: 1, get: e => e.storage && gigabytes(storedIn(e)), show: x => num(x, 2) }, has('requests') && { title: t('Requests'), num: 1, get: e => e.requests }
    ].filter(Boolean), { limit: 12, open: e => openSheet({ type: 'environment', id: e.id }) }),
    !stored && !fileOf('pp-storage') && missingExport('pp-storage'), sources(fileOf('pp-inventory'), fileOf('pp-environments') || fileOf('pp-agents'), fileOf('pp-storage'), ...REQUESTS.map(fileOf)),
    has('storage') && h('p', { class: 'source' }, t('Storage: last day of the export. The default environment only counts what exceeds its included storage.')));
}

// The table and its filters, as for the agents.
function elementList(facts) {
  const list = facts.items, F = { search: '', type: '', place: '', status: '', only: null }, zone = h('div', {}), chosen = h('div', { class: 'chosen' }), counter = h('p', { class: 'note', 'aria-live': 'polite' }), has = field => list.some(x => x[field] != null);
  const keep = x => (!F.only || F.only.has(x)) && (!F.type || (x.type || 'unknown') === F.type) && (!F.place || (x.environment?.id || 'none') === F.place) && (!F.status || (normalize(x.status) || 'unknown') === F.status) && (!F.search || normalize([x.name, elementOwner(x), placeOf(x), ...x.connectors].join(' ')).includes(normalize(F.search)));
  const fill = () => {
    const shown = list.filter(keep); counter.textContent = rowCount(shown.length); chosen.replaceChildren(...(F.only ? [button(`${F.name} ✕`, () => { F.only = null; fill(); })] : []));
    zone.replaceChildren(table('elements', shown, [
      { title: t('Name'), main: 1, up: 1, get: elementName, show: (x, e) => elementLabel(e, x) }, { title: t('Type'), get: x => typeName(x.type) }, { title: t('Environment'), get: placeOf }, { title: t('Status'), get: x => x.status && itemStatus(x.status) }, { title: t('Owner'), get: elementOwner, show: x => personLabelled(x) },
      has('credits') && { title: t('Billed credits'), num: 1, get: x => x.credits, show: credits }, has('requests') && { title: t('Requests'), num: 1, get: x => x.requests }, { title: t('Created on'), num: 1, get: x => x.createdOn, show: longDate }, { title: t('Changed on'), num: 1, get: x => x.modifiedOn, show: longDate }, { title: t('Connectors'), get: x => x.connectors.join(', ') }
    ].filter(Boolean), { limit: 25, open: x => openSheet({ type: 'element', id: x.id }) }));
  };
  const choice = (name, all, groups, label) => groups.length > 1 && h('select', { 'aria-label': all, onchange: e => { F[name] = e.target.value; fill(); } }, h('option', { value: '' }, all), groups.map(([id, l]) => h('option', { value: id }, `${label(id)} (${num(l.length)})`))); fill();
  const fields = h('div', { class: 'filters' }, h('input', { type: 'search', placeholder: t('Name, owner, environment or connector'), 'aria-label': t('Search the inventory'), oninput: e => { F.search = e.target.value; fill(); } }),
    choice('type', t('All types'), facts.types, typeName), choice('place', t('All environments'), facts.places, id => environmentName(facts.environments.find(e => e.id === id))), choice('status', t('All statuses'), facts.statuses, itemStatus));
  return { only: (name, elements) => { Object.assign(F, { search: '', type: '', place: '', status: '', only: new Set(elements), name }); for (const x of fields.children) x.value = ''; fill(); chosen.closest('.card').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); chosen.firstChild.focus({ preventScroll: true }); }, content: [fields, chosen, counter, zone] };
}

function requestsCard() {
  const { days, callers, entitlement, scopes: [byPeople, byServices, byFlows] } = platform(), name = t('Power Automate requests'), files = REQUESTS.map(fileOf), tones = palette(); if (!files.some(Boolean)) return card(name, null, missingExport('pp-requests-users'));
  const all = days.reduce((s, d) => s + d.value, 0), use = c => c.limit ? c.peak / c.limit : null, first = Math.max(0, ...callers.map(c => use(c) || 0)), who = c => personName(c.user || c.id, c.user && findPerson(c.user)?.name);
  return card(name, null, small([[all, t('requests in the period')], byPeople > 0 && [byPeople, t('by {n} people', { n: callers.length })], byServices > 0 && [byServices, t('by application and system identities')], byFlows > 0 && [byFlows, t('by flows with their own license')], first > 0 && [first * 100, t('of the daily limit, at most'), { format: share }], entitlement && [entitlement, t('a day allowed to the application and system identities')]]),
    chart({ days: [t('Days'), calendar(days, { color: tones.usage })] }, name),
    callers.length > 0 && table('callers', callers, [{ title: t('Person'), get: who, show: x => personLabelled(x) }, { title: t('Requests'), num: 1, main: 1, get: c => c.requests }, { title: t('Days'), num: 1, get: c => c.days }, { title: t('Busiest day'), num: 1, get: c => c.peak }, { title: t('Daily limit'), num: 1, get: c => c.limit || null }, { title: t('Share used'), num: 1, get: use, show: x => percent(x, 1) }], { limit: 10, can: c => findPerson(c.user), open: c => openSheet({ type: 'person', id: c.user }) }), sources(...files));
}

export const platformView = {
  id: 'platform', title: tx('Power Platform'),
  draw() {
    const facts = elementFacts(), { environments } = platform(), all = facts && elementList(facts);
    if (all && state.pick?.elements) { const { name, elements } = state.pick; state.pick = null; queueMicrotask(() => all.only(name, elements)); }   // asked by another tab
    return [facts && elementHeadline(facts), environments.length > 0 && environmentsCard(environments), card(t('Inventory'), null, facts ? inventoryContent(facts, all.only) : missingExport('pp-inventory')), requestsCard(), facts && card(t('All elements'), null, all.content, sources(fileOf('pp-inventory'), facts.items.some(x => x.credits != null) && fileOf('pp-agents')))];
  }
};
