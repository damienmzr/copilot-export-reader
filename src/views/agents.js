// Every agent: which ones are used, by how many people, what they cost, and what the registry says about the others.
import { t, tx, num, longDate } from '../i18n.js';
import { state, fileOf, credits, h, card, table, sources, missingExport, total, rowCount, button } from '../base.js';
import { normalize, isUsed, ORIGINS, HARNESSES, originDeduced } from '../reader.js';
import { allAgents, agentName, agentsByUse, agentsByPeople, agentsByMeasure, creditOnlyAgents, useWords, byOrigin, originCounts, harnessCounts } from '../links.js';
import { agentLabel, originLabel, harnessTag, personLabelled } from '../icons.js';
import { chart, headline, threeShapes } from '../look.js';
import { openSheet, statusOf, ownerOf, excerpt } from '../sheet.js';
import { fleet, fleetHeadline, fleetContent } from './fleet.js';
import { sharedAgents, reportedAgents, severalPeople } from './overview.js';

// The table and its filters. The search also reads the instructions.
function agentList(list, listed) {
  const F = { search: '', use: '', origin: '', status: '', only: null }, zone = h('div', {}), chosen = h('div', { class: 'chosen' }), counter = h('p', { class: 'note', 'aria-live': 'polite' }), of = r => r || {};
  const words = useWords()?.map(w => w[0].toUpperCase() + w.slice(1)), USE = { ...(words && { used: [words[0], isUsed], unused: [words[1], a => !isUsed(a)] }), text: [t('With instructions'), a => excerpt(a.registry)] }, count = f => num(list.filter(f).length);
  const keep = a => (!F.only || F.only.has(a)) && (!F.use || USE[F.use][1](a)) && (!F.origin || a.origin === F.origin || a.harness === F.origin) && (!F.status || of(a.registry).status === F.status)
    && (!F.search || normalize([agentName(a), a.registry && ownerOf(a.registry), of(a.registry).description, of(a.registry).instructions].join(' ')).includes(normalize(F.search)));
  const fill = () => {
    const shown = list.filter(keep); counter.textContent = rowCount(shown.length);
    chosen.replaceChildren(...(F.only ? [button(`${F.name} ✕`, () => { F.only = null; fill(); })] : []));
    zone.replaceChildren(table('agents', shown, [
      { title: t('Name'), get: agentName, show: (x, a) => agentLabel(a, x) }, ...(listed ? [{ title: t('Instructions'), get: a => excerpt(a.registry), show: x => h('span', { class: 'excerpt' }, x) }] : []),
      { title: t('Origin'), get: a => t(ORIGINS[a.origin]), show: (x, a) => [x, harnessTag(a.harness)].filter(Boolean) },
      { title: t('People'), num: 1, get: a => a.users }, { title: t('Responses'), num: 1, main: 1, get: a => a.responses }, { title: t('Billed credits'), num: 1, get: a => a.credits, show: credits },
      ...(listed ? [{ title: t('Status'), get: a => a.registry && statusOf(a.registry) }, { title: t('Owner'), get: a => a.registry && ownerOf(a.registry), show: x => personLabelled(x) }] : [{ title: t('Environment'), get: a => a.environments.join(', ') }]), { title: t('Last activity'), num: 1, get: a => a.lastActivity, show: longDate }], { limit: 25, open: a => openSheet({ type: 'agent', id: a.id }) }));
  };
  const choice = (name, label, options) => h('select', { 'aria-label': label, onchange: e => { F[name] = e.target.value; fill(); } }, options.map(([v, x]) => h('option', { value: v }, x)));
  const origins = choice('origin', t('Origin'), [['', t('All origins')], ...Object.keys(ORIGINS).filter(o => list.some(a => a.origin === o)).map(o => [o, `${t(ORIGINS[o])} (${count(a => a.origin === o)})`]), ...Object.keys(HARNESSES).filter(x => list.some(a => a.harness === x)).map(x => [x, `${t(HARNESSES[x])} (${count(a => a.harness === x)})`])]);
  const statuses = [...new Set(list.map(a => of(a.registry).status).filter(Boolean))]; fill();
  const fields = h('div', { class: 'filters' }, h('input', { type: 'search', placeholder: listed ? t('Name, owner or a word of the instructions') : t('Name'), 'aria-label': t('Search for an agent'), oninput: e => { F.search = e.target.value; fill(); } }),
    listed && choice('use', t('Usage'), [['', `${t('All agents')} (${num(list.length)})`], ...Object.entries(USE).map(([id, [name, f]]) => [id, `${name} (${count(f)})`])]), origins,
    statuses.length > 1 && choice('status', t('Status'), [['', t('All statuses')], ...statuses.map(s => [s, `${statusOf({ status: s })} (${count(a => of(a.registry).status === s)})`])]));
  return { choose: o => { F.origin = origins.value = o; fill(); }, only: (name, agents) => { Object.assign(F, { search: '', use: '', origin: '', status: '', only: new Set(agents), name }); for (const x of fields.children) x.value = ''; fill(); chosen.closest('.card').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); chosen.firstChild.focus({ preventScroll: true }); }, content: [fields, chosen, counter, zone] };
}

export const agents = {
  id: 'agents', title: tx('Agents'),
  draw() {
    const f = fileOf('agents-agents'), users = fileOf('agents-users'), registry = fileOf('registry-users'), listed = fileOf('registry-agents'), billing = fileOf('pp-agents'), list = allAgents(), BY = { responses: agentsByUse, people: agentsByPeople, credits: agentsByMeasure };
    if (!list.length) return card(t('Agents'), null, missingExport('agents-agents'));
    const all = agentList(list, listed), facts = fleet(), used = f && headline(reportedAgents().length, { after: t('agents used') }, [[sharedAgents(), severalPeople()[0]], [reportedAgents().length - sharedAgents(), severalPeople()[1]], users && [users.rows.length, t('people')], [total(f, 'responses'), t('responses')], registry && [total(registry, 'sessions'), t('sessions, registry')], creditOnlyAgents() > 0 && [creditOnlyAgents(), t('others, only in the credit report')]]);
    if (state.pick) { const { name, agents: chosen } = state.pick; state.pick = null; queueMicrotask(() => all.only(name, chosen)); }   // asked by another tab
    return [
      facts ? fleetHeadline(facts) : used, card(t('Agent registry'), null, facts ? fleetContent(facts, all.only) : missingExport('registry-agents')),
      card(t('Agents used'), null, facts && used, f ? chart((what, origin) => threeShapes(BY[what](byOrigin(), origin)), t('Agents used'), { filter: { label: t('Origin'), list: what => [['', t('All')], ...originCounts(what).flatMap(([o, n]) => [[o, [originLabel(o), h('b', {}, n)]], ...(o === 'studio' ? harnessCounts(what).map(([x, k]) => [x, [harnessTag(x), h('b', {}, k)]]) : [])])], change: all.choose }, audiences: [['responses', t('By responses')], ['people', t('By people')], ...(billing ? [['credits', t('By measured credits')]] : [])], open: openSheet, tall: true }) : missingExport('agents-agents')),
      card(listed ? t('All agents') : t('Agents, automations, credits'), null, all.content,
        sources(f, billing, listed), billing && f && h('p', { class: 'source' }, list.some(a => a.matchedById) ? t('Usage and credits linked by the ID of the agent, by its name otherwise.') : t('Usage and credits linked by the name of the agent.')),
        listed && h('p', { class: 'source' }, t('Origin: “Platform” column of the agent registry.')), list.some(originDeduced) && h('p', { class: 'source' }, t('Without the agent registry, the origin is deduced. Copilot Studio: agent of the Power Platform export, by its name. Agent Builder: created by a user, according to the Agents report.')), h('p', { class: 'source' }, t('Copilot harness: “Process Agent” feature in the Power Platform export.')))
    ];
  }
};
