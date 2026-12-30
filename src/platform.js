// Power Platform: every element of the inventory, and what each environment holds and consumes.
// Credits, storage and requests are three measures: each one keeps its own field, and nothing adds them up.
import { tx } from './i18n.js';
import { addDays, groupBy, latestByType, normalize, sum } from './reader.js';
import { identities } from './domain.js';

const lower = v => String(v || '').toLowerCase();
export const KINDS_OF_ITEM = { flow: tx('Automations'), app: tx('Apps'), agent: tx('Agents'), site: tx('Sites'), other: tx('Others') };
export const kindOfItem = type => { const n = normalize(type); return /flow|flux/.test(n) ? 'flow' : /agent/.test(n) ? 'agent' : /app|custom page/.test(n) ? 'app' : /site|page/.test(n) ? 'site' : 'other'; };
// A French console writes its types and statuses in French. Here they all take their English name.
const ENGLISH = {
  'application canevas': 'Canvas app', 'application pilotee par modele': 'Model-driven app', 'application generateur d\'application': 'App Builder app', 'flux de cloud': 'Cloud flow', 'flux de bureau': 'Desktop flow', 'flux d\'assistant': 'Agent flow', 'workflows agent workflows': 'Workflow agent flow', 'workflows de l\'assistant de workflows': 'Workflow agent flow',
  composant: 'Component', 'pages personnalisees': 'Custom pages', 'application de code': 'Code app', 'application vibe': 'Vibe app', 'application geree': 'Managed app', site: 'Power Pages site',
  disponible: 'Available', active: 'Activated', desactive: 'Deactivated', suspendu: 'Suspended', bloque: 'Blocked', 'en ligne': 'Online', 'hors connexion': 'Offline', brouillon: 'Draft', 'en quarantaine': 'Quarantined',
  'par defaut': 'Default', developpeur: 'Developer', 'bac a sable': 'Sandbox', essai: 'Trial', 'essai (base sur l\'abonnement)': 'Trial', 'trial (subscription-based)': 'Trial', 'microsoft teams': 'Dataverse for Teams'
};
const english = v => ENGLISH[normalize(v)] || v;
export const ITEM_TYPES = { agent: tx('Agent'), 'canvas app': tx('Canvas app'), 'model-driven app': tx('Model-driven app'), 'code app': tx('Code app'), 'vibe app': tx('Vibe app'), 'app builder app': tx('App Builder app'), 'managed app': tx('Managed app'), 'cloud flow': tx('Cloud flow'), 'desktop flow': tx('Desktop flow'), component: tx('Component'), 'custom pages': tx('Custom pages'), 'agent flow': tx('Agent flow'), 'workflow agent flow': tx('Workflows agent flow'), 'power pages site': tx('Power Pages site') };
export const ITEM_STATUSES = { available: tx('Available'), activated: tx('Activated'), suspended: tx('Suspended'), deactivated: tx('Deactivated'), draft: tx('Draft'), quarantined: tx('Quarantined'), blocked: tx('Blocked'), online: tx('Online'), offline: tx('Offline') };
export const ENVIRONMENT_TYPES = { production: tx('Production'), default: tx('Default environment'), sandbox: tx('Sandbox'), developer: tx('Developer'), trial: tx('Trial'), 'dataverse for teams': tx('Dataverse for Teams') };
const STOPPED = ['suspended', 'deactivated', 'stopped', 'off', 'offline', 'blocked'];

// A person with several licenses has several rows for one day, with the same requests: they count once, with the highest limit.
export function requestDays(f) {
  const days = new Map();
  for (const r of f?.rows || []) {
    const k = [lower(r.environmentId), lower(r.callerId || r.flowId), r.date].join('|'), known = f.schema.id === 'pp-requests-users' && days.get(k);
    if (known) { known.requests = Math.max(known.requests, r.requests || 0); known.entitled = Math.max(known.entitled, r.entitled || 0); }
    else days.set(f.schema.id === 'pp-requests-users' ? k : days.size, { ...r, requests: r.requests || 0, entitled: r.entitled || 0 });
  }
  return [...days.values()];
}

export function platformTable(files) {
  const latest = latestByType(files), rowsOf = type => latest[type]?.rows || [], known = identities(files), environments = new Map(), names = new Map();
  // The same environment is written “Default-…” in one export and “default-…” in another. Without an ID, its name finds it.
  const place = (id, name) => {
    const key = id ? lower(id) : names.get(normalize(name)) || `name:${normalize(name)}`;
    if (!environments.has(key)) environments.set(key, { id: key, name: name || null, type: null, region: null, managed: null, group: null, items: [], credits: null, allocated: null, storage: null, requests: null });
    const e = environments.get(key); if (name) { e.name ||= name; if (!names.has(normalize(name))) names.set(normalize(name), key); } return e;
  };
  const plus = (o, field, n) => { o[field] = (o[field] || 0) + (n || 0); };

  const spent = new Map(), calls = new Map();
  for (const r of rowsOf('pp-agents')) if (r.agentId) { const x = spent.get(lower(r.agentId)) || { credits: 0, nonBilled: 0 }; x.credits += r.credits || 0; x.nonBilled += r.nonBilled || 0; spent.set(lower(r.agentId), x); }
  const users = requestDays(latest['pp-requests-users']), others = [...requestDays(latest['pp-requests-services']), ...requestDays(latest['pp-requests-flows'])];
  for (const r of others) if (r.flowId) calls.set(lower(r.flowId), (calls.get(lower(r.flowId)) || 0) + r.requests);

  const items = rowsOf('pp-inventory').map((row, i) => {
    const r = { ...row, type: english(row.type), status: english(row.status), environmentType: english(row.environmentType) };
    const e = r.environmentId || r.environment ? place(r.environmentId, r.environment) : null, id = lower(r.itemId) || `row:${i}`;
    if (e) { e.type ||= r.environmentType; e.region ||= r.region; e.managed ??= r.managed; e.group ||= r.environmentGroup; }
    const item = { id, name: r.item, type: r.type, kind: kindOfItem(r.type), status: r.status, owner: r.owner, user: known.of(r.owner), createdBy: r.createdBy, creator: known.of(r.createdBy), createdOn: r.createdOn, modifiedBy: /^0{8}-/.test(r.modifiedBy || '') ? null : r.modifiedBy, modifier: known.of(r.modifiedBy), modifiedOn: r.modifiedOn,
      connectors: (r.connectors || '').split(',').map(x => x.trim()).filter(Boolean), environment: e, credits: spent.get(id)?.credits ?? null, nonBilled: spent.get(id)?.nonBilled ?? null, requests: calls.get(id) ?? null };
    e?.items.push(item); return item;
  });

  // Credits per environment: the report that has one row per day. Without it, the one per agent.
  if (rowsOf('pp-environments').length) for (const r of rowsOf('pp-environments')) { const e = place(r.environmentId, r.environment); plus(e, 'credits', (r.prepaid || 0) + (r.payg || 0)); if (r.allocated) e.allocated = Math.max(e.allocated || 0, r.allocated); }
  else for (const r of rowsOf('pp-agents')) if (r.environmentId || r.environment) plus(place(r.environmentId, r.environment), 'credits', r.credits);
  // Storage is a level: the last day of each environment, never a sum of days.
  const stored = new Map();
  for (const r of rowsOf('pp-storage')) { const k = lower(r.environmentId); if (!stored.has(k)) stored.set(k, []); stored.get(k).push(r); }
  for (const rows of stored.values()) {
    const day = rows.map(r => r.date).filter(Boolean).sort().at(-1), of = type => { const l = rows.filter(r => r.date === day && normalize(r.capacity) === type); return l.length ? sum(l, 'megabytes') + sum(l, 'payg') : null; };
    place(rows[0].environmentId, rows[0].environment).storage = { day, database: of('database'), file: of('file'), log: of('log') };
  }
  for (const r of [...users, ...others]) plus(place(r.environmentId, r.environment), 'requests', r.requests);

  // The limit is per person and per day, across the environments.
  const callers = new Map();
  for (const r of users) { const c = callers.get(lower(r.callerId)) || { id: r.callerId, user: known.byId.get(lower(r.callerId)) || null, requests: 0, limit: 0, days: new Map() }; c.requests += r.requests; c.limit = Math.max(c.limit, r.entitled); c.days.set(r.date, (c.days.get(r.date) || 0) + r.requests); callers.set(lower(r.callerId), c); }
  const days = groupBy([...users, ...others].filter(r => r.date), 'date', ['requests']).map(g => ({ date: g.group, value: g.requests })).sort((a, b) => a.date < b.date ? -1 : 1);
  const entitlement = +(rowsOf('pp-requests-services').length && latest['pp-requests-services'].title?.match(/(\d[\d\s,.]*)$/)?.[1].replace(/\D/g, '') || 0) || null;
  const scopes = [users, ...['pp-requests-services', 'pp-requests-flows'].map(id => requestDays(latest[id]))].map(rows => sum(rows, 'requests'));   // one report, three scopes, each with its own limit
  return { items, environments: [...environments.values()], days, scopes, entitlement, callers: [...callers.values()].map(c => ({ ...c, days: c.days.size, peak: Math.max(...c.days.values()) })) };
}

// The inventory in groups. Each element counts once in each split, except in the connectors.
export function platformFacts({ items, environments }, end) {
  const split = of => { const m = new Map(); for (const x of items) for (const k of [of(x)].flat()) if (k) m.set(k, [...(m.get(k) || []), x]); return [...m].sort((a, b) => b[1].length - a[1].length); };
  const created = split(x => x.createdOn?.slice(0, 7)), last = (end || created.map(([m]) => m).sort().at(-1) || '1970-01').slice(0, 7), before = n => addDays(end || `${last}-28`, -n);
  const months = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(+last.slice(0, 4), +last.slice(5) - 12 + i, 1)).toISOString().slice(0, 7));
  return {
    items, environments, kinds: Object.keys(KINDS_OF_ITEM).map(k => [k, items.filter(x => x.kind === k)]).filter(([, l]) => l.length), types: split(x => x.type || 'unknown'), statuses: split(x => normalize(x.status) || 'unknown'),
    places: split(x => x.environment?.id || 'none'), environmentTypes: split(x => normalize(x.environment?.type) || 'unknown'), managed: split(x => x.environment?.managed == null ? 'unknown' : x.environment.managed ? 'yes' : 'no'), regions: split(x => x.environment?.region), groups: split(x => x.environment?.group || 'none'),
    connectors: split(x => [...new Set(x.connectors)]), owners: split(x => lower(x.user || x.owner)), months: months.map(m => [m, created.find(([k]) => k === m)?.[1] || []]),
    // Microsoft gives no owner to a model-driven app: it is not counted as missing one.
    noOwner: items.filter(x => !x.owner && normalize(x.type) !== 'model-driven app'), stopped: items.filter(x => STOPPED.includes(normalize(x.status))), old: items.filter(x => x.modifiedOn && x.modifiedOn < before(180)), recent: items.filter(x => x.createdOn && x.createdOn > before(30))
  };
}

// Two clean tables for Power BI: one row per element, one row per environment. Each measure keeps its own column.
export function platformTables(files, { alias = null } = {}) {
  const { items, environments } = platformTable(files), who = v => v ? (alias ? alias(v) : v) : '', latest = latestByType(files), read = files.filter(f => f.schema), source = type => latest[type]?.rows.length ? `S${String(read.indexOf(latest[type]) + 1).padStart(2, '0')}` : '';
  return {
    platform_items: items.map(x => ({ source_id: source('pp-inventory'), item_id: x.id, item: x.name || '', type: x.type || '', kind: x.kind, status: x.status || '', owner: who(x.user || x.owner), environment_id: x.environment?.id || '', environment: x.environment?.name || '', connectors: x.connectors.join(', '), created: x.createdOn || '', modified: x.modifiedOn || '', billed_credits: x.credits ?? '', non_billed_credits: x.nonBilled ?? '', requests: x.requests ?? '' })),
    platform_environments: environments.map(e => ({ environment_id: e.id, environment: e.name || '', type: e.type || '', region: e.region || '', managed: e.managed == null ? '' : e.managed ? 1 : 0, environment_group: e.group || '', elements: latest['pp-inventory']?.rows.length ? e.items.length : '', billed_credits: e.credits ?? '', storage_date: e.storage?.day || '', database_mb: e.storage?.database ?? '', file_mb: e.storage?.file ?? '', log_mb: e.storage?.log ?? '', requests: e.requests ?? '' }))
  };
}
