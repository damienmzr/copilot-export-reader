// One domain at a time: the same exports, cut down to the people of a domain, before anything is counted.
// An export that does not say who is left out (whole: true) instead of being shown as if it belonged to the domain.
import { domainOf, latestByType, normalize, sum } from './reader.js';

const low = v => String(v || '').toLowerCase(), isAddress = v => String(v || '').includes('@');

// Who is behind a display name or an ID, from the exports that write them next to an address. Two people with the same name: nobody.
export function identities(files) {
  const byName = new Map(), byId = new Map();
  for (const f of files) if (f.schema) for (const r of f.rows) {
    if (!isAddress(r.user)) continue;
    if (r.userId) byId.set(low(r.userId), r.user);
    if (r.name) { const k = normalize(r.name), known = byName.get(k); byName.set(k, known === undefined || low(known) === low(r.user) ? r.user : null); }
  }
  return { byName, byId, of: who => !who ? null : isAddress(who) ? who : byName.get(normalize(who)) || byId.get(low(who)) || null };
}

// The domains of the people in the reports, the most frequent first. The directory only counts when it is alone: it lists every guest.
export function domainsOf(files) {
  const read = list => { const found = new Map(); for (const f of list) for (const r of f.rows) { const d = isAddress(r.user) && domainOf(r.user); if (d) found.set(d, (found.get(d) || new Set()).add(low(r.user))); } return found; };
  const known = files.filter(f => f.schema), reports = read(known.filter(f => f.schema.id !== 'directory')), found = reports.size ? reports : read(known);
  return [...found].map(([domain, people]) => ({ domain, people: people.size })).sort((a, b) => b.people - a.people || a.domain.localeCompare(b.domain));
}

const BY_ADDRESS = ['copilot-users', 'chat-users', 'search-users', 'agents-users', 'agents-pairs', 'registry-users', 'cowork-users', 'costs-sessions', 'costs-users', 'pp-users', 'directory'];

export function onlyDomain(files, domain) {
  const known = identities(files), latest = latestByType(files), here = who => { const user = known.of(who); return !!user && domainOf(user) === domain; };
  const mine = f => f ? f.rows.filter(r => here(r.user)) : [], pairs = latest['agents-pairs'], spent = latest['pp-users'];
  const used = new Set([...mine(pairs), ...mine(spent)].map(r => low(r.agentId)).filter(Boolean)), group = rows => { const m = new Map(); for (const r of rows) { const k = r.agentId || r.agent; if (k) m.set(k, [...(m.get(k) || []), r]); } return [...m]; };
  const licensed = new Set((latest['copilot-users']?.rows || []).map(r => low(r.user)));
  // What a report says per agent, rebuilt from the export that names the people. It takes the name and the period of that export.
  const rebuilt = (f, source, rows) => ({ ...f, schema: { ...f.schema, title: source.schema.title }, period: source.period, rows, derived: true });
  const RULES_OF = {
    'agents-agents': f => pairs?.rows.some(r => isAddress(r.user)) && rebuilt(f, pairs, group(mine(pairs)).map(([id, rows]) => {
      const whole = f.rows.find(r => (r.agentId || r.agent) === id), who = [...new Set(rows.map(r => low(r.user)))], paying = who.filter(u => licensed.has(u)).length;
      return { ...rows[0], ...whole, agentId: rows[0].agentId, agent: rows[0].agent || whole?.agent, activeLicensed: paying, activeUnlicensed: who.length - paying, responses: sum(rows, 'responses'), lastActivity: rows.map(r => r.lastActivity).filter(Boolean).sort().at(-1) || null };
    })),
    'pp-agents': f => spent?.rows.some(r => isAddress(r.user)) && rebuilt(f, spent, group(mine(spent)).map(([id, rows]) => {
      const whole = f.rows.filter(r => (r.agentId || r.agent) === id), { environment = null, environmentId = null, product = null, feature = null } = whole[0] || {}, credits = sum(rows, 'credits');
      return { agent: rows[0].agent, agentId: rows[0].agentId, product, feature: whole.every(r => r.feature === feature) ? feature : null, whole, credits, nonBilled: Math.max(0, +(sum(rows, 'measured') - credits).toFixed(4)), environment, environmentId };
    })),
    // Agents owned in the domain, or used by its people. Two entries of one agent stay together.
    'registry-agents': f => { const bots = new Set(), wanted = r => here(r.owner) || (normalize(r.publisherType) === 'shared' && here(r.publisher)) || used.has(low(r.titleId)) || used.has(low(r.botId)); for (const r of f.rows) if (r.botId && wanted(r)) bots.add(low(r.botId)); return { ...f, rows: f.rows.filter(r => wanted(r) || bots.has(low(r.botId))) }; },
    'pp-inventory': f => ({ ...f, rows: f.rows.filter(r => here(r.owner) || (!r.owner && here(r.createdBy)) || used.has(low(r.itemId))) }),
    'pp-requests-users': f => f.rows.some(r => known.byId.has(low(r.callerId))) && { ...f, rows: f.rows.filter(r => here(r.callerId)) },
    apps: f => ({ ...f, rows: f.rows.filter(r => here(r.user) || here(r.userId)) })
  };
  return files.filter(f => f.schema).map(f => {
    if (!f.rows.length) return f;
    const id = f.schema.id, read = RULES_OF[id] || (BY_ADDRESS.includes(id) && (x => x.rows.some(r => isAddress(r.user)) && { ...x, rows: mine(x) }));
    return (read && read(f)) || { ...f, rows: [], whole: true };
  });
}

// Elements whose owner is a name that no other export links to an address: they belong to no domain.
export function unplaced(files) {
  const known = identities(files); return (latestByType(files)['pp-inventory']?.rows || []).filter(r => (r.owner || r.createdBy) && !known.of(r.owner || r.createdBy)).length;
}
