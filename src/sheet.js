// The sheet of an agent, a person or an app. Each one leads to the others.
import { t, tx, num, longDate } from './i18n.js';
import { groupBy, profile, writeCsv, isUsed, normalize, platformOf, instructionsOf, actionsOf, ORIGINS, HARNESSES } from './reader.js';
import { h, config, state, fileOf, credits, personName, people, table, button, sources, download, sourceText, missingExport } from './base.js';
import { everyone, allAgents, findPerson, findAgent, agentName, appsOf, creditText, personMark, platform, findElement, findEnvironment, elementsOf, agentOf, elementName, environmentName, elementOwner, elementMark, elementLabel, typeName, itemStatus, environmentKind, environmentLabel, gigabytes, storedIn } from './links.js';
import { KINDS_OF_ITEM } from './platform.js';
import { swarm, mix } from './swarm.js';
import { orbit } from './shapes.js';
import { palette, small, visual } from './look.js';
import { appImage, appColor, appMark, agentImage, agentLabel, originColor, personImage, personLabelled, harnessTag, itemColor, itemImage, environmentColor, environmentImage, publisherMark } from './icons.js';
import { bars } from './charts.js';

const block = (title, ...content) => h('section', {}, h('h4', {}, title), content);
const KINDS = { agent: tx('Agent'), automation: tx('Automation') };
const join = list => list.filter(Boolean).join(' · ');
const MOST = 100;                          // people drawn around an agent or an app; the table has them all
const lastSeen = date => date && t('last activity {date}', { date: longDate(date) });

// ---------- what the agent registry knows
const STATUSES = { available: tx('Available'), 'not available': tx('Not available'), draft: tx('Draft'), 'not activated': tx('Not activated') };
const PUBLISHERS_TEXT = { firstparty: 'Microsoft', thirdparty: tx('Third party'), lob: tx('Your organization'), shared: tx('Shared by its creator') };
export const statusOf = r => r.status && t(STATUSES[normalize(r.status)] || r.status), publishedBy = r => r.publisherType && [t(PUBLISHERS_TEXT[normalize(r.publisherType)] || r.publisherType), normalize(r.publisherType) === 'thirdparty' && r.publisher].filter(Boolean).join(', ');
export const ownerOf = r => { const who = r.owner || (normalize(r.publisherType) === 'shared' && r.publisher); return who ? personName(who, r.publisher) : null; };
const sharedWith = r => join([r.sharedUsers > 0 && people(r.sharedUsers), r.sharedGroups > 0 && (r.sharedGroups === 1 ? t('1 group') : t('{n} groups', { n: r.sharedGroups }))]);
const channels = r => (r.channel || '').split(';').filter(Boolean).join(', ');
// Free text written by the creator. The addresses go when names are hidden, but a name inside a sentence cannot be found.
const written = s => state.hideNames ? s.replace(/[^\s<>()"',;:]+@[^\s<>()"',;:]+/g, '[…]') : s;
export const excerpt = r => { const s = instructionsOf(r); return s && written(s).replace(/\s+/g, ' ').slice(0, 140); };
function longText(content) {
  const box = h('p', { class: 'long' }, written(content)); if (content.length < 420 && content.split('\n').length < 8) return box;
  const more = button(t('Read everything'), () => { const all = box.classList.toggle('cut'); more.textContent = all ? t('Read everything') : t('Show less'); }, 'link'); box.classList.add('cut');
  return [box, more];
}
function registryBlocks(a) {
  const r = a.registry; if (a.kind !== 'agent') return [];
  if (!r) return [block(t('Instructions'), fileOf('registry-agents') ? h('p', { class: 'absent' }, t('This agent is not in the agent registry.')) : missingExport('registry-agents'))];
  const row = (name, value) => value && h('li', {}, h('span', {}, name), h('span', {}, value)), owner = r.owner && findPerson(r.owner), actions = actionsOf(r), files = (r.uploadedFiles || '').split(';').map(x => x.trim()).filter(Boolean);
  const abilities = [r.readsItems && t('OneDrive and SharePoint files'), r.graphConnector && t('Copilot connector'), r.code && t('Code interpreter'), r.images && t('Image creation')].filter(Boolean), instructions = instructionsOf(r), chips = list => h('ul', { class: 'chips' }, list.map(x => h('li', {}, written(x))));
  return [
    block(t('Instructions'), instructions ? longText(instructions) : h('p', { class: 'absent' }, r.instructions ? t('In a separate file of the agent, not in the export.') : t('Empty in the agent registry.')), instructions && state.hideNames && h('p', { class: 'note' }, t('This text can contain names.'))),
    block(t('Agent registry'), r.description && longText(r.description), h('ul', { class: 'rows pairs' }, [
      row(t('Status'), statusOf(r)), row(t('Owner'), owner ? h('button', { type: 'button', onclick: () => go({ type: 'person', id: owner.user }) }, personLabelled(ownerOf(r))) : ownerOf(r)), row(t('Published by'), publishedBy(r)), row(t('Channels'), channels(r)), row(t('Shared with'), sharedWith(r)),
      row(t('Created on'), r.createdOn && longDate(r.createdOn)), row(t('Changed on'), r.modifiedOn && longDate(r.modifiedOn)), row(t('Version'), r.version), row(t('Sensitivity'), r.sensitivity)])),
    abilities.length > 0 && block(t('Abilities'), chips(abilities)), actions.length > 0 && block(t('Actions'), chips(actions)), files.length > 0 && block(t('Uploaded files'), chips(files))
  ];
}
// Agents that belong to a person, used or not.
function ownedAgents(user) {
  const f = fileOf('registry-agents'); if (!f) return [];
  return f.rows.filter(r => r.owner && r.owner.toLowerCase() === user.toLowerCase()).map(r => ({ ...r, known: allAgents().find(a => a.registry && (a.registry.titleId === r.titleId || (r.botId && a.registry.botId === r.botId))) }));
}

// What a sheet shows, one number per row, each with its source. For Excel, so the separators follow the language.
const line = (section, item, detail, measure, value, type) => ({ section, item, detail, measure, value, type });
function agentRows(a) {
  const use = 'agents-agents', bill = 'pp-agents', from = 'registry-agents', r = a.registry || {}, about = t('Agent'), name = agentName(a), list = field => [...new Set(a.details.map(r => r[field]).filter(Boolean))].join(', ');
  return [
    line(about, name, '', t('Origin'), t(ORIGINS[a.origin]), platformOf(a.registry) && from), line(about, name, '', t('Harness'), a.harness && t(HARNESSES[a.harness]), bill), line(about, name, '', t('Creator type'), a.creator, use), line(about, name, '', t('Environment'), a.environments.join(', '), bill),
    ...[[t('Status'), statusOf(r)], [t('Owner'), ownerOf(r)], [t('Published by'), publishedBy(r)], [t('Channels'), channels(r)], [t('Created on'), r.createdOn], [t('Changed on'), r.modifiedOn], [t('People it is shared with'), r.sharedUsers], [t('Groups it is shared with'), r.sharedGroups],
      ...(state.hideNames ? [] : [[t('Description'), r.description], [t('Instructions'), instructionsOf(r)]])].map(([measure, value]) => line(about, name, '', measure, value, from)),
    line(about, name, '', t('Last activity'), a.lastActivity, use), line(about, name, '', t('People'), a.users, use), line(about, name, '', t('Responses'), a.responses, use), line(about, name, '', t('Billed credits'), a.credits, bill), line(about, name, '', t('Non-billed credits'), a.nonBilled, bill),
    line(about, name, '', t('AI models'), list('model'), bill), line(about, name, '', t('Knowledge sources'), list('knowledge'), bill), line(about, name, '', t('Tools'), list('tool'), bill),
    ...a.details.flatMap(r => [line(t('What it consumes'), r.feature, join([r.channel, r.environment]), t('Billed credits'), r.credits, bill), line(t('What it consumes'), r.feature, join([r.channel, r.environment]), t('Non-billed credits'), r.nonBilled, bill)]),
    ...a.people.flatMap(p => { const who = personName(p.user, findPerson(p.user)?.name); return [line(t('People'), who, '', t('Billable credits'), p.credits, 'pp-users'), line(t('People'), who, '', t('Measured credits'), p.measured, 'pp-users'), line(t('People'), who, '', t('Responses'), p.responses, 'agents-pairs')]; }),
    line(t('People'), t('not specified'), '', t('Billable credits'), a.unidentified || null, 'pp-users')
  ];
}
function personRows(p, owned) {
  const name = personName(p.user, p.name), about = t('Person'), use = p.licensed ? 'copilot-users' : 'chat-users', kind = profile(p, config);
  return [
    line(about, name, '', t('License'), p.licensed == null ? null : p.licensed ? t('Yes') : t('No'), use), line(about, name, '', t('Department'), p.department, 'directory'), line(about, name, '', t('Profile'), kind && t(kind), use), line(about, name, '', t('Active days'), p.activeDays, use), line(about, name, '', t('Prompts'), p.prompts, use),
    line(about, name, '', t('Agents used'), p.agents, 'agents-users'), line(about, name, '', t('Agent responses'), p.responses, 'agents-users'), line(about, name, '', t('Cowork tasks'), p.tasks, 'cowork-users'), line(about, name, '', t('Cowork credits'), p.serviceCredits, 'costs-users'), line(about, name, '', t('Searches'), p.searches, 'search-users'),
    ...p.apps.map(a => line(t('Apps'), t(a.name), '', t('Last activity'), a.date, use)),
    ...p.agentCredits.flatMap(a => { const known = findAgent(a.id), detail = known?.harness ? t(HARNESSES[known.harness]) : ''; return [line(t('Copilot Studio agents'), a.name, detail, t('Billable credits'), a.credits, 'pp-users'), line(t('Copilot Studio agents'), a.name, detail, t('Measured credits'), a.measured, 'pp-users')]; }),
    ...owned.map(r => line(t('Agents they own'), r.agent, '', t('Status'), statusOf(r), 'registry-agents')),
    line(t('Note'), t('Microsoft states that this data is not meant to evaluate a person.'), '', '', '')
  ];
}
function saveSheet(s) {
  const comma = num(1.5, 1).includes(','), rows = s.rows().filter(r => r.value != null && (r.value !== '' || !r.measure)).map(r => ({ [t('Section')]: r.section, [t('Item')]: r.item, [t('Detail')]: r.detail, [t('Measure')]: r.measure, [t('Value')]: r.value, [t('Source')]: r.type && fileOf(r.type) ? sourceText(fileOf(r.type)) : '' }));
  if (state.sample) rows.unshift({ ...Object.fromEntries(Object.keys(rows[0]).map(k => [k, ''])), [t('Section')]: t('Fictional data') });
  const file = [s.title, state.domain].filter(Boolean).join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
  download(`copilot-${file || 'export'}.csv`, writeCsv(rows, comma ? { separator: ';', decimal: ',' } : {}));
}

function agentSheet(id) {
  const a = findAgent(id), tones = palette(); if (!a) return null;
  const held = elementsOf(a), color = originColor(a.origin), shareOf = p => p.measured || p.credits || p.responses || 0, who = [...a.people].sort((x, y) => shareOf(y) - shareOf(x));
  const used = p => p.measured != null ? t('{a} billable out of {b}', { a: credits(p.credits || 0), b: credits(p.measured) }) : t('{n} responses', { n: p.responses || 0 });
  const uses = groupBy(a.details, r => join([r.feature, r.channel]), ['credits', 'nonBilled']).sort((x, y) => y.credits + y.nonBilled - x.credits - x.nonBilled);
  return {
    icon: agentImage(a), kind: a.origin === 'unknown' || a.kind === 'automation' ? t(KINDS[a.kind]) : `${t('Agent')} · ${t(ORIGINS[a.origin])}`, title: agentName(a), about: join([a.creator, a.environments.join(', '), lastSeen(a.lastActivity), !isUsed(a) && (fileOf('agents-agents') ? t('no use in the period') : t('no usage report'))]), color,
    drawing: who.length > 0 && orbit({ name: agentName(a), value: 1, big: num(who.length), color, icon: agentImage(a), badge: true, detail: people(who.length) }, who.map(p => ({ ...personMark(findPerson(p.user) || p), value: shareOf(p), detail: used(p), caption: true, color: p.credits ? tones.credits : tones.usage }))),
    legend: who.some(p => p.measured != null) ? [[color, t('{n} people in the credit export', { n: who.length })], [tones.credits, t('billable')], [tones.usage, t('not billable')], who.length > MOST && ['transparent', t('the {n} most active', { n: MOST })]].filter(Boolean) : [],
    facts: [[a.users, t('people')], [a.responses, t('responses')], [a.credits, t('billed credits'), { format: credits }], [a.nonBilled || null, t('non-billed credits'), { format: credits }]],
    content: [
      uses.length > 0 && block(t('What it consumes'), bars(uses.map(g => ({ name: g.group, a: g.credits, b: g.nonBilled })), [{ id: 'a', name: t('Billed'), color: tones.credits }, { id: 'b', name: t('Non-billed'), color: tones.profiles[0] }], { format: credits })),
      ...registryBlocks(a),
      held.length > 0 && block(t('Power Platform'), h('ul', { class: 'rows' }, held.map(x => h('li', {}, h('button', { type: 'button', onclick: () => go({ type: 'element', id: x.id }) }, environmentLabel(x.environment)), h('span', {}, itemStatus(x.status)))))),
      ...[['model', tx('AI models')], ['knowledge', tx('Knowledge sources')], ['tool', tx('Tools')]].map(([field, name]) => { const values = [...new Set(a.details.map(r => r[field]).filter(Boolean))]; return values.length > 0 && block(t(name), h('ul', { class: 'chips' }, values.map(v => h('li', {}, v)))); }),
      who.length > 0 && block(a.sources.includes('pp-users') ? t('People, credit export') : t('People'), table('sheet', who, [
        { title: t('Person'), get: p => personName(p.user, findPerson(p.user)?.name), show: x => personLabelled(x) }, who.some(p => p.responses != null) && { title: t('Responses'), num: 1, get: p => p.responses }, { title: t('Billable'), num: 1, get: p => p.credits, show: credits }, { title: t('Measured'), num: 1, main: 1, get: p => p.measured, show: credits }].filter(Boolean), { limit: 8, can: p => findPerson(p.user), open: p => go({ type: 'person', id: p.user }) }),
        a.unidentified > 0 && h('p', { class: 'note' }, t('{n} credits without an identified person.', { n: credits(a.unidentified) })))
    ],
    tag: harnessTag(a.harness), rows: () => agentRows(a), files: a.sources.map(fileOf), footnote: a.matchedById ? t('Usage and credits linked by the ID of the agent.') : a.matchedByName ? t('Usage and credits linked by the name of the agent.') : !a.details.length && a.namesakes.length > 0 && t('Agents of the same name in the credit report: {n}. Their credits are not added here.', { n: a.namesakes.length })
  };
}

function personSheet(user) {
  const p = findPerson(user), tones = palette(); if (!p) return null;
  const top = Math.max(1, ...p.agentCredits.map(a => a.measured)), kind = profile(p, config), name = personName(p.user, p.name), target = a => { const known = findAgent(a.id); return known && { type: 'agent', id: known.id }; };
  const owned = ownedAgents(p.user), held = platform().items.filter(x => x.user && x.user.toLowerCase() === p.user.toLowerCase()), calls = platform().callers.find(c => c.user && c.user.toLowerCase() === p.user.toLowerCase());
  const links = [...p.apps.filter(a => a.inPeriod).map(a => ({ name: t(a.name), value: .4, detail: lastSeen(a.date), color: '#ffffff', icon: appImage(a.name), item: { type: 'app', id: a.name } })),
    ...p.agentCredits.map(a => ({ name: a.name, value: .5 + a.measured / top / 2, detail: creditText(a.measured), color: '#ffffff', icon: agentImage(findAgent(a.id) || a), caption: true, item: target(a) }))];
  return {
    icon: personImage(tones.usage), kind: t('Person'), title: name, color: tones.usage, about: join([p.department, p.licensed ? t('Copilot license') : p.licensed === false && t('No license'), kind && t(kind), lastSeen(p.lastActivity)]),
    drawing: links.length > 0 && orbit({ name, value: 1, color: tones.usage, icon: personImage(), detail: kind ? t(kind) : '' }, links), legend: [],
    facts: [[p.activeDays, t('active days')], [p.prompts, t('prompts')], [p.agents, t('agents used')], [p.responses, t('agent responses')], [p.tasks, t('Cowork tasks')], [p.credits || null, t('Copilot Studio credits'), { format: credits }], [p.serviceCredits, t('Cowork credits'), { format: credits }], [p.searches, t('searches')], [calls?.requests, t('Power Automate requests')]],
    content: [
      p.apps.length > 0 && block(t('Apps, last activity'), h('ul', { class: 'rows' }, [...p.apps].sort((a, b) => a.date < b.date ? 1 : -1).map(a => h('li', { class: !a.inPeriod && 'old' }, h('button', { type: 'button', disabled: !a.inPeriod, onclick: () => go({ type: 'app', id: a.name }) }, appMark(a.name)), h('span', {}, longDate(a.date)))))),
      p.agentCredits.length > 0 && block(t('Copilot Studio agents'), h('ul', { class: 'rows' }, p.agentCredits.map(a => h('li', {}, h('button', { type: 'button', disabled: !target(a), onclick: () => go(target(a)) }, agentLabel(findAgent(a.id) || a, a.name), harnessTag(findAgent(a.id)?.harness)), h('span', {}, t('{a} billable out of {b}', { a: credits(a.credits), b: credits(a.measured) })))))),
      owned.length > 0 && block(t('Agents they own'), table('owned', owned, [{ title: t('Name'), get: r => r.agent, show: (x, r) => r.known ? agentLabel(r.known, x) : x }, { title: t('Status'), get: statusOf }, { title: t('Changed on'), num: 1, get: r => r.modifiedOn, show: longDate }], { limit: 8, can: r => r.known, open: r => go({ type: 'agent', id: r.known.id }) })),
      held.length > 0 && block(t('Owned in the Power Platform'), table('held', held, [{ title: t('Name'), get: elementName, show: (x, e) => elementLabel(e, x) }, { title: t('Environment'), get: e => environmentName(e.environment) }, { title: t('Status'), get: e => e.status && itemStatus(e.status) }], { limit: 8, open: e => go({ type: 'element', id: e.id }) })),
      p.agents > p.agentCredits.length && h('p', { class: 'note' }, t('Agents used: {n} in the Agents report, which does not name them.', { n: p.agents }))
    ],
    rows: () => [...personRows(p, owned), line(t('Power Platform'), name, '', t('Power Automate requests'), calls?.requests, 'pp-requests-users'), ...held.map(x => line(t('Owned in the Power Platform'), elementName(x), environmentName(x.environment), t('Status'), itemStatus(x.status), 'pp-inventory'))], files: [...everyone().matched, owned.length > 0 && fileOf('registry-agents'), held.length > 0 && fileOf('pp-inventory'), calls && fileOf('pp-requests-users')], footnote: t('Microsoft states that this data is not meant to evaluate a person.')
  };
}

function appSheet(name) {
  const found = ['copilot-users', 'chat-users'].map(type => ({ licensed: type === 'copilot-users', f: fileOf(type), app: appsOf(type).find(a => a.name === name) })).filter(x => x.app), tones = palette(); if (!found.length) return null;
  const rows = found.flatMap(x => x.app.rows.map(r => ({ ...r, licensed: x.licensed }))).sort((a, b) => (b.activeDays || 0) - (a.activeDays || 0)), count = licensed => found.find(x => x.licensed === licensed)?.app.rows.length;
  return {
    icon: appImage(name), kind: t('App'), title: t(name), color: appColor(name), about: t('used at least once'),
    drawing: orbit({ name: t(name), value: 1, big: num(rows.length), color: '#ffffff', icon: appImage(name), detail: people(rows.length) }, rows.map(r => ({ ...personMark(r), value: r.activeDays || .5, color: r.licensed ? tones.usage : tones.profiles[1] })), MOST),
    legend: [[tones.usage, t('with a license')], [tones.profiles[1], t('without a license')], rows.length > MOST && ['transparent', t('the {n} most active', { n: MOST })]].filter(Boolean),
    facts: [[count(true), t('with a license')], [count(false), t('without a license')]],
    content: [block(t('People'), table('sheet', rows, [{ title: t('Person'), get: r => personName(r.user, r.name), show: x => personLabelled(x) }, { title: t('License'), get: r => r.licensed ? t('Yes') : t('No') }, { title: t('Active days'), num: 1, main: 1, get: r => r.activeDays }, { title: t('Prompts'), num: 1, get: r => r.prompts }], { limit: 10, open: r => go({ type: 'person', id: r.user }) }))],
    files: found.map(x => x.f), footnote: t('Active days and prompts cover all apps.')
  };
}

// ---------- Power Platform
const pairs = list => h('ul', { class: 'rows pairs' }, list.filter(([, v]) => v).map(([name, value]) => h('li', {}, h('span', {}, name), h('span', {}, value))));
function elementSheet(id) {
  const x = findElement(id), tones = palette(); if (!x) return null;
  const e = x.environment, owner = x.user && findPerson(x.user), agent = agentOf(x), color = itemColor(x.kind), inside = 'pp-inventory', name = elementName(x), by = (user, written) => written && personName(user || written, written);
  const links = [e && { name: environmentName(e), value: 1, detail: environmentKind(e.type), color: mix(environmentColor(e.type), '#ffffff', .82), icon: environmentImage(e.type), caption: true, item: { type: 'environment', id: e.id } }, x.owner && { name: elementOwner(x), value: 1, detail: t('Owner'), color: tones.usage, icon: personImage(), caption: true, item: owner && { type: 'person', id: owner.user } },
    ...x.connectors.map(c => ({ name: c, value: .8, detail: t('Connector'), color: '#ffffff', icon: publisherMark(c), caption: true }))].filter(Boolean);
  return {
    icon: itemImage(x), kind: typeName(x.type), title: name, color, about: join([environmentName(e), x.status && itemStatus(x.status)]), legend: [], drawing: links.length > 1 && orbit({ name, value: 1, color, icon: itemImage(x), badge: true, detail: typeName(x.type) }, links),
    facts: [[x.credits, t('billed credits'), { format: credits }], [x.nonBilled || null, t('non-billed credits'), { format: credits }], [x.requests, t('requests')], [x.connectors.length || null, t('connectors')]],
    content: [
      block(t('Details'), pairs([[t('Environment'), e && h('button', { type: 'button', onclick: () => go({ type: 'environment', id: e.id }) }, environmentLabel(e))], [t('Owner'), owner ? h('button', { type: 'button', onclick: () => go({ type: 'person', id: owner.user }) }, personLabelled(elementOwner(x))) : elementOwner(x)], [t('Status'), x.status && itemStatus(x.status)], [t('Created on'), x.createdOn && longDate(x.createdOn)], [t('Created by'), by(x.creator, x.createdBy)], [t('Changed on'), x.modifiedOn && longDate(x.modifiedOn)], [t('Changed by'), by(x.modifier, x.modifiedBy)]])),
      agent && block(t('Usage and credits'), h('ul', { class: 'rows' }, h('li', {}, h('button', { type: 'button', onclick: () => go({ type: 'agent', id: agent.id }) }, agentLabel(agent, agentName(agent)))))),
      x.connectors.length > 0 && block(t('Connectors'), h('ul', { class: 'chips' }, x.connectors.map(c => h('li', {}, c))))
    ],
    rows: () => [...[[t('Type'), typeName(x.type)], [t('Environment'), environmentName(e)], [t('Environment type'), e?.type && environmentKind(e.type)], [t('Status'), x.status && itemStatus(x.status)], [t('Owner'), elementOwner(x)], [t('Connectors'), x.connectors.join(', ')], [t('Created on'), x.createdOn], [t('Changed on'), x.modifiedOn]].map(([measure, value]) => line(t('Details'), name, '', measure, value, inside)), line(t('Details'), name, '', t('Billed credits'), x.credits, 'pp-agents'), line(t('Details'), name, '', t('Requests'), x.requests, 'pp-requests-services')],
    files: [fileOf(inside), x.credits != null && fileOf('pp-agents')]
  };
}
function environmentSheet(id) {
  const e = findEnvironment(id), tones = palette(); if (!e) return null;
  const color = environmentColor(e.type), name = environmentName(e), many = kind => e.items.filter(x => x.kind === kind).length || null, stored = storedIn(e), spent = fileOf('pp-environments') ? 'pp-environments' : 'pp-agents';
  return {
    icon: environmentImage(e.type), kind: t('Environment'), title: name, color, about: join([e.type && environmentKind(e.type), e.region, e.managed != null && (e.managed ? t('managed') : t('not managed')), e.group]), legend: [],
    drawing: e.items.length > 0 && orbit({ name, value: 1, big: num(e.items.length), color: '#ffffff', icon: environmentImage(e.type), detail: t('{n} elements', { n: e.items.length }) }, [...e.items].sort((a, b) => a.kind.localeCompare(b.kind)).map(x => ({ ...elementMark(x, typeName(x.type)), color: mix(itemColor(x.kind), '#ffffff', .82), value: 1 })), MOST),
    facts: [...Object.entries(KINDS_OF_ITEM).map(([k, label]) => [many(k), t(label), { icon: null }]), [e.credits, t('credits'), { format: credits }], [stored && gigabytes(stored), t('GB of storage'), { format: v => num(v, 2) }], [e.requests, t('requests')]],
    content: [
      stored > 0 && block(t('Storage on {date}', { date: longDate(e.storage.day) }), bars([['database', t('Database')], ['file', t('Files')], ['log', t('Logs')]].map(([k, label]) => ({ name: label, v: gigabytes(e.storage[k] || 0) })), [{ id: 'v', name: t('Storage, GB'), color: tones.usage }], { format: v => `${num(v, 2)} ${t('GB')}` })),
      e.items.length > 0 && block(t('Elements'), table('inside', e.items, [{ title: t('Name'), get: elementName, show: (x, i) => elementLabel(i, x) }, { title: t('Owner'), get: elementOwner }, { title: t('Status'), get: x => x.status && itemStatus(x.status) }, e.items.some(x => x.credits != null) && { title: t('Credits'), num: 1, main: 1, get: x => x.credits, show: credits }].filter(Boolean), { limit: 12, open: x => go({ type: 'element', id: x.id }) }))
    ],
    rows: () => [...[[t('Environment type'), e.type && environmentKind(e.type)], [t('Region'), e.region], [t('Managed environment'), e.managed == null ? null : e.managed ? t('Yes') : t('No')], [t('Environment group'), e.group]].map(([m, v]) => line(t('Environment'), name, '', m, v, 'pp-inventory')), line(t('Environment'), name, '', t('Billed credits'), e.credits, spent), ...[['database', t('Database, GB')], ['file', t('Files, GB')], ['log', t('Logs, GB')]].map(([k, m]) => line(t('Environment'), name, e.storage?.day || '', m, e.storage?.[k] == null ? null : gigabytes(e.storage[k]), 'pp-storage')), line(t('Environment'), name, '', t('Requests'), e.requests, 'pp-requests-users'), ...e.items.map(x => line(t('Elements'), elementName(x), typeName(x.type), t('Status'), itemStatus(x.status), 'pp-inventory'))],
    files: [e.items.length > 0 && fileOf('pp-inventory'), e.credits != null && fileOf(spent), e.storage && fileOf('pp-storage'), e.requests != null && fileOf('pp-requests-users')]
  };
}

const SHEETS = { agent: agentSheet, person: personSheet, app: appSheet, element: elementSheet, environment: environmentSheet };
let dialog, drawing, trail = [];

function render() {
  const item = trail.at(-1), s = SHEETS[item.type](item.id); if (s && !visual()) s.drawing = null;   // its links are also in the lists below
  if (!s) { trail.pop(); if (!trail.length) dialog.close(); return; }
  state.replay = true; for (const id of ['sheet', 'owned', 'held', 'inside']) delete state.sort[id];
  dialog.style.setProperty('--c', s.color); dialog.setAttribute('aria-label', s.title);
  const icon = (sign, label, action, style = '') => { const b = button(sign, action, `round ${style}`); b.setAttribute('aria-label', label); return b; };
  dialog.replaceChildren(...[
    h('header', {}, trail.length > 1 && icon('←', t('Back'), () => { trail.pop(); render(); }), h('p', { class: 'kind' }, h('img', { src: s.icon, alt: '', width: 26, height: 26 }), s.kind), s.rows && button(t('Export'), () => saveSheet(s), 'save'), icon('×', t('Close'), () => dialog.close(), 'close')),
    h('h2', { tabindex: -1 }, s.title), s.tag, s.about && h('p', { class: 'about' }, s.about), small(s.facts),
    s.drawing && drawing.host, s.drawing && s.legend.length > 0 && h('p', { class: 'legend' }, s.legend.map(([color, name]) => h('span', {}, h('i', { style: `background:${color}` }), name))),
    ...s.content, sources(...s.files), s.footnote && h('p', { class: 'source' }, s.footnote)].filter(Boolean));
  if (s.drawing) drawing.set(s.drawing, s.title);
  dialog.scrollTop = 0; dialog.querySelector('h2').focus({ preventScroll: true });
}
function go(item) { trail.push(item); render(); }

export function openSheet(item) {
  if (dialog?.open) return go(item);
  const d = dialog = h('dialog', { class: 'sheet' }), before = document.activeElement, tip = document.getElementById('tip');
  drawing = swarm({ open: go, alive: true, paper: '#f3f5f4' }); trail = [];
  d.addEventListener('close', () => { tip.hidden = true; document.body.append(tip); d.remove(); before?.focus?.({ preventScroll: true }); });
  d.addEventListener('click', e => { const b = d.getBoundingClientRect(); if (e.target === d && (e.clientX < b.left || e.clientY < b.top)) d.close(); });
  document.body.append(d); d.showModal(); go(item);
}

// ---------- one field to find people, agents and apps
export function search() {
  const found = h('ul', { class: 'found', hidden: true }), label = t('Find a person, an agent, an app, a flow'), simple = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); let all;
  const index = () => [
    ...[...new Set(['copilot-users', 'chat-users'].flatMap(type => appsOf(type).map(a => a.name)))].map(n => ({ name: t(n), icon: appImage(n), kind: t('App'), item: { type: 'app', id: n } })),
    ...allAgents().map(a => ({ name: agentName(a), icon: agentImage(a), kind: a.origin === 'unknown' ? t(KINDS[a.kind]) : t(ORIGINS[a.origin]), item: { type: 'agent', id: a.id } })),
    ...platform().environments.filter(e => e.name).map(e => ({ name: e.name, icon: environmentImage(e.type), kind: t('Environment'), item: { type: 'environment', id: e.id } })),
    ...platform().items.filter(x => !agentOf(x)).map(x => ({ name: elementName(x), icon: itemImage(x), kind: typeName(x.type), item: { type: 'element', id: x.id } })),
    ...everyone().rows.map(p => ({ name: personName(p.user, p.name), more: state.hideNames ? '' : p.user, icon: personImage(config.colors.usage), kind: t('Person'), item: { type: 'person', id: p.user } }))];
  const close = () => { found.hidden = true; }, choose = x => { close(); field.value = ''; openSheet(x.item); };
  const look = () => {
    const q = simple(field.value.trim()); all ||= index();
    const hits = q ? all.filter(x => simple(`${x.name} ${x.more || ''}`).includes(q)).sort((a, b) => simple(b.name).startsWith(q) - simple(a.name).startsWith(q)).slice(0, 8) : [];
    found.replaceChildren(...(hits.length ? hits.map(x => h('li', {}, h('button', { type: 'button', onclick: () => choose(x) }, h('img', { src: x.icon, alt: '', width: 22, height: 22 }), h('span', {}, x.name), h('small', {}, x.kind)))) : [h('li', { class: 'none' }, t('Nothing found'))])); found.hidden = !q;
  };
  const field = h('input', { type: 'search', placeholder: label, 'aria-label': label, oninput: look });
  const box = h('div', { class: 'search', onfocusout: e => { if (!box.contains(e.relatedTarget)) close(); }, onkeydown: e => {
    const list = [...found.querySelectorAll('button')], at = list.indexOf(e.target);
    if (e.code === 'Escape') close();
    else if (e.code === 'Enter' && e.target === field) list[0]?.click();
    else if (e.code === 'ArrowDown' && !found.hidden) { e.preventDefault(); (list[at + 1] || list[0])?.focus(); }
    else if (e.code === 'ArrowUp' && at >= 0) { e.preventDefault(); (list[at - 1] || field).focus(); }
  } }, field, found);
  return box;
}
