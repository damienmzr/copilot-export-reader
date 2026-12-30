// Recognizes, reads and checks the native CSV exports. No network access, no dependency, no translation:
// alerts and details are returned as { text, vars } and translated by the interface.
import { tx, msg } from './i18n.js';

const INVISIBLE = /[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;
const SPACES = /[\s\u00A0\u202F]+/g;
const MONTHS = { janv: 1, jan: 1, january: 1, janvier: 1, fevr: 2, fev: 2, feb: 2, fevrier: 2, february: 2, mars: 3, mar: 3, march: 3, avr: 4, avril: 4, apr: 4, april: 4, mai: 5, may: 5, juin: 6, jun: 6, june: 6, juil: 7, juillet: 7, jul: 7, july: 7, aout: 8, aug: 8, august: 8, sept: 9, sep: 9, septembre: 9, september: 9, oct: 10, octobre: 10, october: 10, nov: 11, novembre: 11, november: 11, dec: 12, decembre: 12, december: 12 };

export const normalize = s => String(s ?? '').replace(INVISIBLE, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘`´]/g, "'").replace(SPACES, ' ').trim().toLowerCase();

// ---------- cells

export function parseCsv(input) {
  const s = input.replace(/^\uFEFF/, ''), end = s.indexOf('\n'), first = end < 0 ? s : s.slice(0, end);
  const count = x => first.split(x).length;
  const separator = count(';') > count(',') ? ';' : count('\t') > count(',') ? '\t' : ',';
  const all = []; let row = [], cell = '', quoted = false;
  const closeCell = () => { row.push(cell); cell = ''; };
  const closeRow = () => { cell = cell.replace(/\r$/, ''); closeCell(); all.push(row); row = []; };
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (s[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === separator) closeCell();
    else if (c === '\n') closeRow();
    else cell += c;
  }
  if (cell !== '' || row.length) closeRow();
  const filled = all.filter(r => r.some(v => v.trim() !== ''));
  return { separator, headers: (filled[0] || []).map(v => v.replace(INVISIBLE, '').trim()), rows: filled.slice(1), openQuote: quoted };
}

export const isEmpty = v => { const s = String(v ?? '').replace(INVISIBLE, '').trim(); return s === '' || /^'?[-\u2013\u2014]+$/.test(s); };

// A number written the French or the English way, with a unit, a currency or invisible marks.
export function parseNumber(v, style = 'en') {
  if (isEmpty(v)) return null;
  let s = String(v).replace(INVISIBLE, '').replace(SPACES, '').replace(/[^\d.,\-+eE]/g, '').replace(/[eE]$/, '').replace(/[.,]+$/, '');
  if (!/\d/.test(s)) return null;
  const dot = s.lastIndexOf('.'), comma = s.lastIndexOf(',');
  if (dot >= 0 && comma >= 0) s = dot > comma ? s.replace(/,/g, '') : s.replace(/\./g, '').replace(',', '.');
  else if (comma >= 0) s = style === 'fr' || !/^[-+]?\d{1,3}(,\d{3})+$/.test(s) ? s.replace(',', '.') : s.replace(/,/g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

const toIso = (y, m, d) => { const x = new Date(Date.UTC(y, m - 1, d)); return x.getUTCFullYear() === y && x.getUTCMonth() === m - 1 && x.getUTCDate() === d ? x.toISOString().slice(0, 10) : null; };
export const addDays = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);

// Returns { date: 'YYYY-MM-DD' | null, doubtful, swappable, unreadable }. Kinds: date, date-us (month first), date-registry.
export function parseDate(v, kind = 'date', style = 'en') {
  if (isEmpty(v)) return { date: null };
  const s = String(v).replace(INVISIBLE, '').replace(SPACES, ' ').trim(); let m;
  if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})/))) return { date: toIso(+m[1], +m[2], +m[3]), swappable: kind === 'date-registry' && !/[T ]\d/.test(s) };
  if ((m = s.match(/^(\d{1,2})([/.])(\d{1,2})[/.](\d{4}|\d{2})(?!\d)/))) {
    const a = +m[1], b = +m[3], year = +m[4] + (m[4].length === 2 ? 2000 : 0), us = kind === 'date-us' || / [AP]M$/i.test(s);
    if (m[2] === '.') return { date: toIso(year, b, a) };                 // dots are always day first
    const monthFirst = a <= 12 && (us || b > 12 || (style === 'en' && kind !== 'date-registry'));
    const bothWays = a <= 12 && b <= 12 && a !== b && !us, registry = kind === 'date-registry';
    return { date: monthFirst ? toIso(year, a, b) : toIso(year, b, a), doubtful: bothWays && !registry && kind !== 'date-local', swappable: bothWays && registry };
  }
  const n = normalize(s).replace(/[.,]/g, ' ').replace(/ +/g, ' ');
  if ((m = n.match(/(\d{1,2})(?:er)? ([a-z]+) (\d{4})/)) && MONTHS[m[2]]) return { date: toIso(+m[3], MONTHS[m[2]], +m[1]) };
  if ((m = n.match(/([a-z]+) (\d{1,2}) (\d{4})/)) && MONTHS[m[1]]) return { date: toIso(+m[3], MONTHS[m[1]], +m[2]) };
  return { date: null, unreadable: true };
}

export const isHidden = v => /^[0-9A-F]{32}$/i.test(v) || (!/[@\s]/.test(v) && v.length >= 40 && /^[\w+/=-]+$/.test(v));

// ---------- files

export const allNames = c => [...c.names, ...(c.names_fr || [])];

// Two reports with the same columns: `only` names the column that tells them apart, and what it contains. Without any row, the file name decides.
function fits(schema, headers, fileName, rows) {
  if (!schema.only) return true;
  const names = allNames(schema.columns.find(c => c.id === schema.only.column)).map(normalize), at = headers.findIndex(x => names.includes(x)), values = rows.map(r => normalize(r[at])).filter(Boolean);
  return at >= 0 && values.length ? values.every(v => new RegExp(schema.only.pattern, 'i').test(v)) : new RegExp(schema.pattern, 'i').test(fileName);
}
// Looks for the schema by its headers, then by the file name and the number of columns.
export function recognize(schemas, headers, fileName, rows = []) {
  const n = headers.map(normalize); let best = null;
  for (const schema of schemas) {
    const required = schema.columns.filter(c => !c.optional);
    const place = schema.columns.map(c => n.findIndex(x => allNames(c).some(name => normalize(name) === x)));
    const missing = schema.columns.filter((c, i) => !c.optional && place[i] < 0), unknown = headers.filter((x, i) => x && !place.includes(i));
    const share = 1 - missing.length / required.length, score = share - unknown.length / (n.length * 4 || 1);
    if (share >= 0.75 && (!best || score > best.score) && fits(schema, n, fileName, rows)) best = { schema, place, score, method: 'headers', missing: missing.map(c => c.names[0]), unknown };
  }
  if (best) return best;
  const candidates = schemas.filter(s => s.pattern !== '^$' && new RegExp(s.pattern, 'i').test(fileName) && s.columns.filter(c => !c.optional).length === headers.length);
  if (candidates.length !== 1) return null;
  let k = 0;
  return { schema: candidates[0], place: candidates[0].columns.map(c => c.optional ? -1 : k++), method: 'position', missing: [], unknown: [] };
}

const NO_PERIOD = { start: null, end: null, certain: false, source: msg(tx('unknown')) };

function findPeriod(schema, rows, fileName, modifiedOn) {
  const p = schema.period, period = (start, end, certain, source) => ({ start, end, certain, source }); let m;
  if (p.origin === 'snapshot') { const on = fileName.match(new RegExp(p.pattern))?.[1] || modifiedOn; return on ? period(on, on, on !== modifiedOn, msg(tx('date of the export'))) : { ...NO_PERIOD }; }
  if (p.origin === 'column') {
    const end = rows.map(r => r[p.end]).filter(Boolean).sort().at(-1), days = Math.max(0, ...rows.map(r => r[p.column] || 0));
    if (end && days) return period(addDays(end, 1 - days), end, true, msg(tx('read in the file')));
  }
  if (p.origin === 'dates') {
    const d = rows.map(r => r[p.column]).filter(Boolean).sort();
    if (d.length) {
      const days = p.daysPattern && (m = fileName.match(new RegExp(p.daysPattern))) ? +m[1] : 0;
      if (days && modifiedOn && daysBetween(d.at(-1), modifiedOn) >= 0) return period(addDays(modifiedOn, -days), modifiedOn, false, msg(tx('{days} days from the file name, ending on the file date'), { days }));
      return period(d[0], d.at(-1), !!p.certain, msg(tx('from the first to the last day with consumption')));
    }
  }
  if (p.origin === 'name' && (m = fileName.match(new RegExp(p.pattern)))) {
    const groups = m.slice(1), written = groups.find(x => /[-_]/.test(x)), days = +(groups.find(x => /^\d+$/.test(x)) || p.days || 0);
    const end = written ? (written.includes('_') ? written.split('_').reverse().join('-') : written) : modifiedOn;
    if (end && p.month) return period(end.slice(0, 8) + '01', end, false, msg(tx('month to date, assumed')));
    if (end && days) return period(addDays(end, 1 - days), end, !!written, written ? msg(tx('read in the file name')) : msg(tx('{days} days from the file name, ending on the file date'), { days }));
  }
  if (p.origin === 'name' && p.days) {
    const column = schema.columns.find(c => c.type.startsWith('date'))?.id, sure = rows.filter(r => !(r._swappable || []).includes(column)).map(r => r[column]).filter(Boolean).sort();
    if (sure.length) return period(addDays(sure.at(-1), 1 - p.days), sure.at(-1), false, msg(tx('renamed file: {days} days before its last certain date'), { days: p.days }));
  }
  if (modifiedOn && p.month) return period(modifiedOn.slice(0, 8) + '01', modifiedOn, false, msg(tx('month to date, assumed')));
  if (modifiedOn && p.days && p.origin === 'none') return period(addDays(modifiedOn, 1 - p.days), modifiedOn, false, msg(tx('{days} days before the file date, assumed'), { days: p.days }));
  return { ...NO_PERIOD };
}

export function readExport(schemas, name, content, modifiedOn = null) {
  const csv = parseCsv(content), alerts = []; let found = recognize(schemas, csv.headers, name, csv.rows), title = null;
  // Some reports start with a sentence. The headers are then on the second line.
  if (!found && csv.headers.length === 1 && csv.rows.length) {
    const headers = csv.rows[0].map(v => v.replace(INVISIBLE, '').trim()), rows = csv.rows.slice(1); found = recognize(schemas, headers, name, rows);
    if (found) { title = csv.headers[0]; Object.assign(csv, { headers, rows }); }
  }
  const alert = (level, text, vars) => alerts.push({ level, text, vars });
  if (!found) {
    alert('error', csv.headers.length > 1 ? tx('Export not recognized: its columns match no known file.') : tx('This file is not a readable CSV.'));
    return { name, schema: null, headers: csv.headers, rows: [], alerts, period: { ...NO_PERIOD } };
  }
  const { schema, place } = found, same = (names, i) => (names || []).some(x => normalize(x) === normalize(csv.headers[place[i]]));
  // The language of the headers settles the meaning of the comma.
  const style = schema.columns.some((c, i) => place[i] >= 0 && same(c.names_fr, i) && !same(c.names, i)) ? 'fr' : 'en';
  // The console writes these dates in its own language. A number above 12 settles the order for the whole file; without any, the language of the headers does.
  const local = schema.columns.flatMap((c, i) => c.type === 'date-local' && place[i] >= 0 ? csv.rows.map(r => r[place[i]]?.match(/^\s*(\d{1,2})\/(\d{1,2})\/\d/)).filter(Boolean) : []);
  const order = local.some(m => +m[1] > 12) ? 'fr' : local.some(m => +m[2] > 12) ? 'en' : style;
  if (found.method === 'position') alert('warning', tx('Recognized by its file name and number of columns, not by its headers. Check the column order before you use the numbers.'));
  if (found.missing.length) alert('warning', tx('Expected columns not found: {list}. Microsoft may have changed the export.'), { list: found.missing.join(', ') });
  if (found.unknown.length && !schema.partial) alert('info', tx('Unknown columns, ignored: {list}.'), { list: found.unknown.join(', ') });
  if (csv.openQuote) alert('error', tx('The file ends in the middle of a cell: incomplete download.'));

  let doubtful = 0, unreadable = 0, shifted = 0; const currencies = new Set();
  const read = {
    number(o, c, v) {
      o[c.id] = parseNumber(v, style); if (o[c.id] === null && !isEmpty(v)) unreadable++;
      if (c.id === 'cost' && /\$|€|£|USD|EUR/.test(v || '')) currencies.add(/€|EUR/.test(v) ? 'EUR' : /£/.test(v) ? 'GBP' : 'USD');
    },
    date(o, c, v) {
      const d = parseDate(v, c.type, c.type === 'date-local' ? order : style); o[c.id] = d.date;
      if (d.doubtful) doubtful++; if (d.unreadable) unreadable++; if (d.swappable) (o._swappable ||= []).push(c.id);
    },
    boolean(o, c, v) { o[c.id] = isEmpty(v) ? null : /^(oui|yes|true|vrai)$/i.test(v.trim()); },
    text(o, c, v) { o[c.id] = isEmpty(v) ? null : v.replace(INVISIBLE, '').trim(); }
  };
  const readerOf = c => read[c.type === 'integer' ? 'number' : c.type.startsWith('date') ? 'date' : c.type] || read.text;
  const rows = csv.rows.map(cells => {
    if (cells.length !== csv.headers.length) shifted++;
    const o = {}; schema.columns.forEach((c, i) => readerOf(c)(o, c, place[i] < 0 ? undefined : cells[place[i]])); return o;
  }).filter(o => Object.entries(o).some(([k, v]) => k !== '_swappable' && v !== null));
  if (!csv.rows.length) alert('warning', tx('The file only has its headers: no data for the period.'));
  else if (!rows.length) alert('error', tx('Every cell is a dash. The export contains no usable data.'));

  const period = findPeriod(schema, rows, name, modifiedOn), inside = d => d >= period.start && d <= period.end;
  let fixed = 0, undecided = 0;
  for (const o of rows) {
    for (const column of o._swappable || []) {
      const d = o[column]; if (!d || !period.end) continue;
      const swapped = toIso(+d.slice(0, 4), +d.slice(8, 10), +d.slice(5, 7)); if (!swapped || swapped === d) continue;
      if (!inside(d) && inside(swapped)) { o[column] = swapped; fixed++; } else if (inside(d) && inside(swapped)) undecided++;
    }
    delete o._swappable;
  }
  if (fixed) alert('info', tx('{n} date(s) with day and month swapped, put back in order: they fell outside the period of the export.'), { n: fixed });
  if (undecided) alert('warning', tx('{n} date(s) that read both ways, left as they are.'), { n: undecided });
  if (doubtful) alert('warning', tx('{n} date(s) with no certain order between day and month.'), { n: doubtful });
  if (unreadable) alert('warning', tx('{n} unreadable cell(s), left empty.'), { n: unreadable });
  if (shifted) alert('error', tx('{n} row(s) do not have the right number of cells. The file was probably opened and saved again.'), { n: shifted });
  if (schema.family !== 'inventory') {
    if (!period.end && rows.length) alert('warning', tx('Unknown period: enter it before you read the numbers.'));
    else if (!period.certain) alert('info', tx('Period to confirm: {source}.'), { source: period.source });
  }
  const people = schema.columns.filter(c => c.type === 'person').map(c => c.id), names = rows.flatMap(o => people.map(k => o[k]).filter(Boolean));
  const hidden = names.length ? (names.every(isHidden) ? 'yes' : names.some(isHidden) ? 'partly' : 'no') : null;
  return { name, schema, title, method: found.method, style, separator: csv.separator, headers: csv.headers, rows, alerts, period, hidden, currency: [...currencies][0] || null };
}

// ---------- calculations

export const sum = (rows, field) => rows.reduce((s, o) => s + (o[field] || 0), 0);
export const distinct = (rows, field) => new Set(rows.map(o => o[field]).filter(Boolean)).size;
export const median = values => { const s = [...values].sort((a, b) => a - b), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };

// Returns [{ group, rows, …sums of the requested fields }].
export function groupBy(rows, by, fields) {
  const groups = new Map();
  for (const r of rows) {
    const k = typeof by === 'function' ? by(r) : r[by] ?? '', g = groups.get(k) || { group: k, rows: 0 };
    g.rows++; for (const f of fields) g[f] = (g[f] || 0) + (r[f] || 0); groups.set(k, g);
  }
  return [...groups.values()];
}

// Agents, automations, or AI tools for which the export does not name the caller.
export const CATEGORIES = [tx('Agents'), tx('Automations'), tx('AI tools, caller not specified')];
export function creditCategory(row) {
  const feature = normalize(row.feature), product = normalize(row.product);
  if (product === 'power automate' || feature === 'agent flow actions' || feature === 'workflows') return CATEGORIES[1];
  return feature.startsWith('text and generative ai tools') ? CATEGORIES[2] : CATEGORIES[0];
}

const inPeriod = (d, p) => !!d && !!p.start && d >= p.start && d <= p.end;
export const isActive = (row, period) => (row.prompts || 0) > 0 || (row.activeDays || 0) > 0 || inPeriod(row.lastActivity, period);

// One file per type: the most recent. Two windows of the same report are never added up.
export function latestByType(files) {
  const latest = {};
  for (const f of files) if (f.schema) { const other = latest[f.schema.id]; if (!other || (f.period.end || '') > (other.period.end || '')) latest[f.schema.id] = f; }
  return latest;
}

const wholePercent = (a, b) => b ? Math.round(a / b * 100) : null;

export function indicators(files, { licenses = null, regularDays = 8, sharedAgentUsers = 2 } = {}) {
  const latest = latestByType(files), list = [];
  const add = (id, title, type, compute) => {
    const source = latest[type] || null;
    list.push({ id, title, type, source, ...(source?.rows.length ? compute(source, source.rows) : { missing: source ? tx('This file is empty.') : null }) });
  };
  const active = f => f.rows.filter(r => isActive(r, f.period));
  add('active', tx('Active Copilot users'), 'copilot-users', (f, rows) => {
    const n = active(f).length;
    return licenses ? { value: wholePercent(n, licenses), unit: '%', detail: msg(tx('{n} active for {licenses} assigned licenses'), { n, licenses }) }
      : { value: n, unit: tx('people'), detail: msg(tx('out of {rows} in the table, former licenses included. Enter your assigned licenses to get a rate.'), { rows: rows.length }) };
  });
  add('regularity', tx('Regularity'), 'copilot-users', f => {
    const a = active(f);
    return { value: median(a.map(r => r.activeDays || 0)), unit: tx('active days'), detail: msg(tx('median of the {n} active people'), { n: a.length }) };
  });
  add('unused', tx('Licenses without usage'), 'copilot-users', (f, rows) => ({
    value: rows.length - active(f).length, unit: tx('people'),
    detail: licenses ? msg(tx('without activity in the period, former licenses included. The table counts {rows} people for {licenses} assigned licenses.'), { rows: rows.length, licenses }) : msg(tx('without activity in the period, former licenses included'))
  }));
  add('candidates', tx('Candidates for a license'), 'chat-users', (f, rows) => ({
    value: rows.filter(r => (r.activeDays || 0) >= regularDays).length, unit: tx('people'),
    detail: msg(tx('without a license, with at least {days} active days. You can change this threshold.'), { days: regularDays })
  }));
  add('registry', tx('Agents in the registry'), 'registry-agents', f => {
    const { all, inHouse, publishers } = registryFacts(agentsTable(files), f.period.end), of = id => publishers.find(p => p[0] === id)?.[1].length || 0;
    return { value: all.length, unit: tx('agents'), detail: msg(tx('{inHouse} created in-house, {microsoft} from Microsoft, {third} from third parties'), { inHouse: inHouse.length, microsoft: of('microsoft'), third: of('third') }) };
  });
  add('shared', tx('Agents used by several people'), 'agents-agents', (f, rows) => ({
    value: rows.filter(a => (a.activeLicensed || 0) + (a.activeUnlicensed || 0) >= sharedAgentUsers).length, unit: tx('agents'),
    detail: msg(tx('with at least {n} people, out of {total} active agents'), { n: sharedAgentUsers, total: rows.length })
  }));
  add('studio-credits', tx('Credits of agents and automations'), 'pp-agents', (f, rows) => {
    const g = groupBy(rows, creditCategory, ['credits']);
    return { value: sum(rows, 'credits'), unit: tx('billed credits'), parts: CATEGORIES.map(c => ({ name: c, value: g.find(x => x.group === c)?.credits || 0 })), detail: msg('Copilot Studio, Power Automate') };
  });
  add('service-credits', tx('Credits of Microsoft 365 services'), 'costs-services', (f, rows) => ({
    value: sum(rows, 'credits'), unit: tx('credits'),
    detail: msg(tx('estimated cost {cost} {currency}. Cowork and app hosting included.'), { cost: sum(rows, 'cost'), currency: rows.find(r => r.currency)?.currency || '' })
  }));
  add('concentration', tx('Concentration'), 'pp-agents', (f, rows) => {
    const g = groupBy(rows, r => r.agentId || r.agent, ['credits']).sort((a, b) => b.credits - a.credits), total = sum(rows, 'credits');
    if (!total) return { value: 0, unit: tx('billed credits'), detail: msg(tx('nothing to split in this period')) };
    return { value: wholePercent(sum(g.slice(0, 3), 'credits'), total), unit: '%', detail: msg(tx('of billed credits come from the top 3, out of {n}'), { n: g.filter(x => x.credits > 0).length }) };
  });
  return list;
}

// ---------- people

// Replaces each person with a number. The same person keeps the same number for as long as the function lives.
export function pseudonymizer(label = () => 'Person') {
  const known = new Map();
  return v => {
    if (!v) return v;
    const k = String(v).toLowerCase(); if (!known.has(k)) known.set(k, String(known.size + 1).padStart(3, '0'));
    return `${label()} ${known.get(k)}`;
  };
}

// One line per person. Two exports are matched only when names have the same form: clear address, short code or long code.
const nameForm = v => /@/.test(v) ? 'address' : /^[0-9A-F]{32}$/i.test(v) ? 'short code' : 'other';
export const domainOf = user => !isHidden(user) && user.includes('@') ? user.split('@').pop().toLowerCase() : null;
export function peopleTable(files) {
  const latest = latestByType(files), base = [latest['copilot-users'], latest['chat-users']].find(f => f?.rows.length), people = new Map(), matched = [], excluded = [];
  if (!base) return { rows: [], matched, excluded };
  const form = f => { const r = f.rows.find(x => x.user); return r ? nameForm(r.user) : null; }, reference = form(base);
  const add = (type, action) => {
    const f = latest[type]; if (!f?.rows.length) return;
    if (form(f) !== reference) { excluded.push(f); return; }
    matched.push(f);
    for (const r of f.rows) {
      if (!r.user) continue;
      const k = r.user.toLowerCase();
      if (!people.has(k)) people.set(k, { user: r.user, name: null, licensed: null, active: null, activeDays: null, prompts: null, agents: null, responses: null, credits: null, serviceCredits: null, tasks: null, searches: null, lastActivity: null, department: null, domain: domainOf(r.user), apps: [], agentCredits: [] });
      const o = people.get(k);
      if (r.name && !isHidden(r.name)) o.name ||= r.name;
      action(o, r, f);
      if (r.lastActivity && r.lastActivity > (o.lastActivity || '')) o.lastActivity = r.lastActivity;
    }
  };
  const usage = licensed => (o, r, f) => {
    if (o.licensed !== null) return;
    Object.assign(o, { licensed, active: isActive(r, f.period), activeDays: r.activeDays, prompts: r.prompts });
    for (const c of appColumns(f.schema)) if (r[c.id]) o.apps.push({ name: appName(c), date: r[c.id], inPeriod: inPeriod(r[c.id], f.period) });
  };
  add('copilot-users', usage(true));
  add('chat-users', usage(false));
  add('agents-users', (o, r) => { o.agents = r.agentCount; o.responses = r.responses; });
  add('search-users', (o, r) => { o.searches = r.searches; });
  add('cowork-users', (o, r) => { o.tasks = r.tasks; });
  add('costs-users', (o, r) => { o.serviceCredits = r.credits; });
  add('pp-users', (o, r) => { o.credits = (o.credits || 0) + (r.credits || 0); if (r.agent) o.agentCredits.push({ id: r.agentId || r.agent, name: r.agent, credits: r.credits || 0, measured: r.measured || 0 }); });
  // The directory describes the people of the reports: it never adds anyone.
  const list = latest.directory;
  if (list?.rows.length) {
    if (form(list) !== reference) excluded.push(list);
    else { matched.push(list); for (const r of list.rows) { const o = r.user && people.get(r.user.toLowerCase()); if (o) o.department = r.department; } }
  }
  return { rows: [...people.values()], matched, excluded };
}

// One line per agent, automation or tool. The Agents report and the Power Platform use different IDs for the same agent:
// only the name links them, and only when it is unique on both sides. Usage and credits stay in separate fields.
const NOBODY = /^0{8}-/;
// Where an agent comes from. The agent registry names the tool. Without it, two facts tell it: the Power Platform export only lists what runs on
// Copilot Studio credits, and Microsoft describes the agents created by a user as made “using tools like agent builder”. The others stay unspecified.
export const ORIGINS = { studio: 'Copilot Studio', builder: 'Agent Builder', sharepoint: 'SharePoint', foundry: 'Microsoft Foundry', microsoft: 'Microsoft', partner: tx('Third party'), org: tx('Your organization'), automation: tx('Automation'), unknown: tx('not specified') };
const PLATFORMS = [[/copilot studio/, 'studio'], [/agent builder/, 'builder'], [/sharepoint/, 'sharepoint'], [/foundry/, 'foundry']], PUBLISHERS = { firstparty: 'microsoft', thirdparty: 'partner' };
export const platformOf = r => PLATFORMS.find(([name]) => name.test(normalize(r?.platform)))?.[1] || null;
const namedOrigin = a => platformOf(a.registry) || PUBLISHERS[normalize(a.registry?.publisherType)];
export const isUsed = a => a.sources.some(s => s !== 'registry-agents');
// Deduced: the registry is missing, or does not name the tool.
export const originDeduced = a => a.kind === 'agent' && !namedOrigin(a) && a.origin !== 'unknown';
export function originOf(a) {
  const named = namedOrigin(a);
  if (named && a.kind !== 'automation') return named;
  const creator = normalize(a.creator || ''), sharePoint = /^usage:SP_/.test(a.id);
  if (a.kind === 'automation') return 'automation';
  if (creator.includes('microsoft')) return 'microsoft';
  if (/third|partner|tiers|partenaire/.test(creator)) return 'partner';
  if (a.category === CATEGORIES[0] || a.details?.some(r => creditCategory(r) === CATEGORIES[0]) || (!a.category && a.sources.includes('pp-users'))) return 'studio';
  if (a.namesakes?.length) return a.namesakes.length >= a.sameName ? 'studio' : 'unknown';
  if (/user|utilisateur/.test(creator)) return sharePoint ? 'unknown' : 'builder';
  return /org/.test(creator) || normalize(a.registry?.publisherType) === 'lob' ? 'org' : 'unknown';
}

// The harness of a Copilot Studio agent. Microsoft names “Process Agents” the ones powered by the Microsoft Copilot harness, and describes
// the features below for the standard one. With anything else, the harness stays unspecified.
export const HARNESSES = { copilot: tx('Copilot harness'), standard: tx('Standard harness') };
const STANDARD_FEATURES = ['classic answer', 'generative answer', 'agent action', 'graph grounding', 'tenant graph grounding'];
export function harnessOf(a) {
  if (a.origin !== 'studio') return null;
  const of = rows => { const features = rows.flatMap(r => r.whole || r).map(r => normalize(r.feature)); return features.includes('process agent') ? 'copilot' : features.some(x => STANDARD_FEATURES.includes(x)) ? 'standard' : null; };
  const all = [...new Set((a.details?.length || !a.namesakes?.length ? [a.details || []] : a.namesakes).map(of))];
  return all.length === 1 ? all[0] : null;
}

// Some agents keep their instructions in a separate file: the export then only has a reference such as $[file('…')].
export const instructionsOf = r => !r?.instructions || /^\$\[[^\]]*\]$/.test(r.instructions) ? null : r.instructions;
export function actionsOf(r) { try { return JSON.parse(r.actionList).map(x => x.name).filter(Boolean); } catch { return []; } }

export function agentsTable(files) {
  const latest = latestByType(files), rowsOf = type => latest[type]?.rows || [], list = [], byName = new Map(), byId = new Map();
  const add = o => { const x = { id: '', name: null, kind: 'agent', creator: null, licensed: null, unlicensed: null, users: null, responses: null, lastActivity: null, credits: null, nonBilled: null, category: null, details: [], environments: [], namesakes: [], sameName: 0, people: [], unidentified: 0, sources: [], registry: null, matchedByName: false, matchedById: false, ...o }; list.push(x); return x; };
  // The registry has both IDs. The same Copilot Studio agent can have two entries, shared by its creator and published by the organization.
  const lower = v => String(v || '').toLowerCase(), titles = new Map(), bots = new Map();
  for (const r of rowsOf('registry-agents')) { if (r.titleId) titles.set(lower(r.titleId), r); if (r.botId) bots.set(lower(r.botId), [...(bots.get(lower(r.botId)) || []), r]); }
  const byTitle = new Map(), couldBe = (x, id) => { const r = titles.get(lower(x.id.slice(6))), platform = platformOf(r); return !r || ((!platform || platform === 'studio') && (!r.botId || lower(r.botId) === lower(id))); };
  for (const r of rowsOf('agents-agents')) {
    const x = add({ id: `usage:${r.agentId || r.agent}`, name: r.agent, creator: r.creator, licensed: r.activeLicensed, unlicensed: r.activeUnlicensed, users: (r.activeLicensed || 0) + (r.activeUnlicensed || 0), responses: r.responses, lastActivity: r.lastActivity, sources: ['agents-agents'] });
    const k = normalize(r.agent); byName.set(k, [...(byName.get(k) || []), x]); byId.set(r.agentId, x); byTitle.set(lower(r.agentId), x);
  }
  const groups = new Map();
  for (const r of rowsOf('pp-agents')) { const k = r.agentId || r.agent; if (k) groups.set(k, [...(groups.get(k) || []), r]); }
  const billed = new Map(), holder = (id, name) => billed.get(`${id}|${normalize(name)}`) || billed.get(id), idsOf = x => new Set([...billed].filter(([, b]) => b === x).map(([k]) => k.split('|')[0]));
  const isAutomation = rows => groupBy(rows, creditCategory, ['credits', 'nonBilled']).sort((a, b) => b.credits - a.credits || b.nonBilled - a.nonBilled)[0].group === CATEGORIES[1];
  const attach = (x, rows, how) => {
    const details = [...x.details, ...rows], category = groupBy(details, creditCategory, ['credits', 'nonBilled']).sort((a, b) => b.credits - a.credits || b.nonBilled - a.nonBilled)[0].group;
    Object.assign(x, { kind: category === CATEGORIES[1] ? 'automation' : 'agent', credits: sum(details, 'credits'), nonBilled: sum(details, 'nonBilled'), category, details, environments: [...new Set(details.map(r => r.environment).filter(Boolean))], ...how });
    if (!x.sources.includes('pp-agents')) x.sources.push('pp-agents');
  };
  // The registry links by ID. Without it, by name: an agent renamed in the period has rows under both names, and an agent copied from one
  // environment to another has one ID in each. Two agents of the same name in the same environment, or in the Agents report, stay apart.
  const named = new Map(), rest = new Map();
  for (const [id, rows] of groups) {
    const exact = !isAutomation(rows) && (bots.get(lower(id)) || []).map(r => byTitle.get(lower(r.titleId))).find(Boolean);
    if (exact) { attach(exact, rows, { matchedById: true }); billed.set(id, exact); continue; }
    rest.set(id, rows); if (isAutomation(rows)) continue;
    for (const g of new Set(rows.map(r => normalize(r.agent)))) if ((byName.get(g) || []).some(x => couldBe(x, id))) named.set(g, [...(named.get(g) || []), { id, rows: rows.filter(r => normalize(r.agent) === g) }]);
  }
  for (const [name, parts] of named) {
    const used = byName.get(name), places = parts.map(p => p.rows[0].environmentId || p.rows[0].environment || ''), free = used.length === 1 && !used[0].matchedById && parts.every(p => couldBe(used[0], p.id));
    if (free && new Set(places).size === parts.length) for (const p of parts) { attach(used[0], p.rows, { matchedByName: true }); billed.set(`${p.id}|${name}`, used[0]); rest.set(p.id, rest.get(p.id).filter(r => !p.rows.includes(r))); }
    else for (const x of used) if (!x.matchedById) { x.namesakes = parts.filter(p => couldBe(x, p.id)).map(p => p.rows); x.sameName = used.length; }
  }
  for (const [id, rows] of rest) { if (rows.length) { const x = add({ id: `credits:${id}`, name: rows[0].agent }); attach(x, rows, {}); billed.set(id, x); } else if (!billed.has(id)) billed.set(id, holder(id, groups.get(id)[0].agent)); }
  const link = (x, type, r) => {
    if (!x.sources.includes(type)) x.sources.push(type);
    if (!r.user || NOBODY.test(r.userId || '')) { x.unidentified += r.credits || 0; return; }
    let p = x.people.find(q => q.user.toLowerCase() === r.user.toLowerCase()); if (!p) x.people.push(p = { user: r.user, credits: null, measured: null, responses: null });
    for (const k of ['credits', 'measured', 'responses']) if (r[k] != null) p[k] = (p[k] || 0) + r[k];
  };
  for (const r of rowsOf('pp-users')) {
    const id = r.agentId || r.agent; if (!id) continue;
    if (!holder(id, r.agent)) billed.set(id, add({ id: `credits:${id}`, name: r.agent }));
    link(holder(id, r.agent), 'pp-users', r);
  }
  for (const r of rowsOf('agents-pairs')) if (byId.has(r.agentId)) link(byId.get(r.agentId), 'agents-pairs', r);
  // Several entries for one agent: the published one wins, the others fill what it lacks.
  const entriesOf = bot => [...(bots.get(lower(bot)) || [])].sort((a, b) => (a.publisherType === 'Shared') - (b.publisherType === 'Shared'));
  const merge = (own, twin) => ({ ...twin, ...Object.fromEntries(Object.entries(own || {}).filter(([k, v]) => v != null && v !== '' && !(k === 'instructions' && !instructionsOf(own)))) });
  for (const x of list) {
    const own = titles.get(lower(x.id.replace(/^usage:/, ''))), entries = [own, ...(own?.botId ? entriesOf(own.botId) : []), ...[...idsOf(x)].flatMap(entriesOf)].filter(Boolean); if (!entries.length) continue;
    x.registry = entries.reduce(merge); x.sources.push('registry-agents');
  }
  // The other agents of the registry, that no report counts. Two entries with the same Bot Id are the same agent.
  const seen = new Set(list.flatMap(x => x.registry ? [lower(x.registry.titleId), x.registry.botId && lower(x.registry.botId)] : [])); for (const id of billed.keys()) seen.add(lower(id.split('|')[0]));
  for (const r of rowsOf('registry-agents')) {
    const bot = r.botId && lower(r.botId), title = lower(r.titleId); if ((title && seen.has(title)) || (bot && seen.has(bot))) continue;
    const [first, ...others] = bot ? entriesOf(bot) : [r];
    for (const e of [first, ...others]) if (e.titleId) seen.add(lower(e.titleId)); if (bot) seen.add(bot);
    add({ id: `registry:${first.titleId || first.botId || first.agent}`, name: first.agent, registry: others.reduce(merge, first), sources: ['registry-agents'] });
  }
  for (const x of list) { x.origin = originOf(x); x.harness = harnessOf(x); }
  return list;
}

// The agent registry in groups of agents. Each agent counts once, even with two entries.
export const PUBLISHER_NAMES = { users: tx('Your users'), org: tx('Your organization'), microsoft: 'Microsoft', third: tx('Third parties'), other: tx('not specified') };
const PUBLISHER_IDS = { shared: 'users', lob: 'org', firstparty: 'microsoft', thirdparty: 'third' };
export const publisherOf = r => PUBLISHER_IDS[normalize(r.publisherType)] || 'other';
export function registryFacts(agents, end) {
  const all = agents.filter(a => a.registry), split = (list, of) => { const m = new Map(); for (const a of list) for (const k of [of(a)].flat()) if (k) m.set(k, [...(m.get(k) || []), a]); return [...m].sort((a, b) => b[1].length - a[1].length); };
  const has = f => all.filter(a => f(a.registry)), inHouse = all.filter(a => ['users', 'org'].includes(publisherOf(a.registry))), own = f => inHouse.filter(a => f(a.registry)), ownerOrCreator = r => r.owner || (publisherOf(r) === 'users' && r.publisher) || null;
  const last = (end || all.map(a => a.registry.createdOn || '').sort().at(-1) || '1970-01-01').slice(0, 7), months = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(+last.slice(0, 4), +last.slice(5) - 12 + i, 1)).toISOString().slice(0, 7));
  const created = split(inHouse, a => a.registry.createdOn?.slice(0, 7)), day = n => addDays(end || `${last}-28`, -n);
  return {
    all, inHouse, publishers: split(all, a => publisherOf(a.registry)), origins: split(all, a => a.origin), statuses: split(all, a => a.registry.status || 'unknown'), tools: split(inHouse, a => platformOf(a.registry) || 'unknown'),
    owners: split(inHouse, a => ownerOrCreator(a.registry)?.toLowerCase()), thirdParties: split(all.filter(a => publisherOf(a.registry) === 'third'), a => a.registry.publisher), channels: split(all, a => [...new Set((a.registry.channel || '').split(';').map(x => x.trim()))]),
    noOwner: own(r => !ownerOrCreator(r)), old: own(r => r.modifiedOn && r.modifiedOn < day(180)), opened: own(r => r.sharedUsers > 0 || r.sharedGroups > 0), recent: own(r => r.createdOn && r.createdOn > day(30)), months: months.map(m => [m, created.find(([k]) => k === m)?.[1] || []]),
    abilities: { text: has(instructionsOf), code: has(r => r.code), images: has(r => r.images), actions: has(r => r.actions), files: has(r => r.readsItems || r.readsOneDrive || r.readsSharePoint), uploads: has(r => r.hasFiles), connector: has(r => r.graphConnector) }
  };
}

// Four profiles, from the active days. “No usage” means no activity at all, not only zero counted days.
export const PROFILES = [tx('No usage'), tx('Occasional'), tx('Regular'), tx('Frequent')];
export function profile(r, { regularDays = 8, frequentDays = 16 } = {}) {
  if (r.active === null) return null;
  if (!r.active) return PROFILES[0];
  const days = r.activeDays || 0;
  return days >= frequentDays ? PROFILES[3] : days >= regularDays ? PROFILES[2] : PROFILES[1];
}
export function profileCounts(f, settings) {
  const g = groupBy(f.rows, r => profile({ ...r, active: isActive(r, f.period) }, settings), []);
  return PROFILES.map(p => ({ name: p, value: g.find(x => x.group === p)?.rows || 0 }));
}

// The per-app columns: dChatWork, dTeams, dWord…
export const appColumns = schema => schema.columns.filter(c => /^d[A-Z]/.test(c.id));
const APP_NAMES = { 'Microsoft 365 Copilot (app)': tx('Copilot app'), 'Copilot Chat (work)': tx('Chat, work'), 'Copilot Chat (web)': tx('Chat, web'), 'Copilot.cloud.microsoft': 'copilot.cloud' };
export const appName = c => { const n = c.names[0].replace(/^Last activity date of /, '').replace(/ \(UTC\)$/, ''); return APP_NAMES[n] || n.replace(/ Copilot$/, ''); };

// Cumulative credits of the last month in the per-environment export, with the capacity allocated that day.
export function monthToDate(f, environment) {
  const rows = f.rows.filter(r => r.date && r.environment === environment), end = rows.map(r => r.date).sort().at(-1); if (!end) return [];
  const points = []; let total = 0, allocated = null;
  for (let d = end.slice(0, 7) + '-01'; d <= end; d = addDays(d, 1)) {
    const today = rows.filter(r => r.date === d);
    total += sum(today, 'prepaid') + sum(today, 'payg'); allocated = today.find(r => r.allocated != null)?.allocated ?? allocated;
    points.push({ date: d, total, allocated: allocated || null });
  }
  return points;
}

// ---------- output

// Clean tables: one per topic, ISO dates, decimal point, and a source_id column that prevents mixing. Always in English.
export function cleanTables(files, { alias = null } = {}) {
  const T = { sources: [], usage_people: [], usage_apps: [], agents: [], agents_people: [], agents_registry: [], credits: [] };
  const who = r => { const v = r.user || r.name; return v ? (alias ? alias(v) : v) : ''; };
  const fill = a => a.text.replace(/\{(\w+)\}/g, (_, k) => a.vars?.[k]?.text ?? a.vars?.[k] ?? '');
  files.filter(f => f.schema).forEach((f, i) => {
    const source_id = `S${String(i + 1).padStart(2, '0')}`, type = f.schema.id, services = 'Microsoft 365 services';
    T.sources.push({ source_id, type, report: f.schema.title, console: f.schema.console, period_start: f.period.start || '', period_end: f.period.end || '', period_certain: f.period.certain ? 1 : 0, rows: f.rows.length, names_hidden: f.hidden || '', alerts: f.alerts.filter(a => a.level !== 'info').map(fill).join(' | ') });
    const credit = o => T.credits.push({ source_id, type, date: '', environment: '', category: '', item: '', feature: '', channel: '', model: '', person: '', credits: '', non_billed_credits: '', cost: '', currency: '', ...o });
    const usage = (r, actions, unit, licensed) => {
      T.usage_people.push({ source_id, type, person: who(r), copilot_license: licensed, actions: actions ?? '', unit, active_days: r.activeDays ?? '', last_activity: r.lastActivity || '' });
      for (const c of appColumns(f.schema)) if (r[c.id]) T.usage_apps.push({ source_id, person: who(r), app: appName(c), last_activity: r[c.id], in_period: inPeriod(r[c.id], f.period) ? 1 : 0 });
    };
    const agentPerson = (r, actions, unit) => T.agents_people.push({ source_id, type, person: who(r), agent: r.agent || '', agent_count: r.agentCount ?? '', actions: actions ?? '', unit, last_activity: r.lastActivity || '' });
    const RULES = {
      'copilot-users': r => usage(r, r.prompts, 'prompts', 1),
      'chat-users': r => usage(r, r.prompts, 'prompts', 0),
      'search-users': r => usage(r, r.searches, 'searches', 1),
      'cowork-users': r => usage(r, r.tasks, 'tasks', ''),
      'agents-agents': r => T.agents.push({ source_id, agent_id: r.agentId || '', agent: r.agent || '', creator: r.creator || '', active_licensed: r.activeLicensed ?? '', active_unlicensed: r.activeUnlicensed ?? '', responses: r.responses ?? '', last_activity: r.lastActivity || '' }),
      'agents-users': r => agentPerson(r, r.responses, 'responses'),
      'agents-pairs': r => agentPerson(r, r.responses, 'responses'),
      'registry-users': r => agentPerson(r, r.sessions, 'sessions'),
      // Free texts stay out: descriptions, instructions and file names can contain names that no pseudonym replaces.
      'registry-agents': r => T.agents_registry.push({ source_id, agent_id: r.titleId || '', bot_id: r.botId || '', agent: r.agent || '', status: r.status || '', platform: r.platform || '', publisher_type: r.publisherType || '', channel: r.channel || '', owner: r.owner ? (alias ? alias(r.owner) : r.owner) : '', created: r.createdOn || '', modified: r.modifiedOn || '', shared_people: r.sharedUsers ?? '', shared_groups: r.sharedGroups ?? '', has_instructions: r.instructions ? 1 : 0, has_actions: r.actions ? 1 : 0 }),
      'pp-agents': r => credit({ environment: r.environment || '', category: creditCategory(r), item: r.agent || '', feature: r.feature || '', channel: r.channel || '', model: r.model || '', credits: r.credits ?? '', non_billed_credits: r.nonBilled ?? '' }),
      'pp-environments': r => { for (const [k, category] of [['prepaid', 'Prepaid'], ['payg', 'Pay-as-you-go']]) if (r[k]) credit({ date: r.date || '', environment: r.environment || '', category, credits: r[k] }); },
      'pp-users': r => credit({ item: r.agent || '', person: who(r), credits: r.credits ?? '', non_billed_credits: r.measured != null ? +(r.measured - (r.credits || 0)).toFixed(4) : '' }),
      'costs-services': r => credit({ item: r.service || '', category: services, credits: r.credits ?? '', cost: r.cost ?? '', currency: r.currency || '' }),
      'costs-sessions': r => credit({ date: r.date || '', item: r.service || '', category: services, model: r.model || '', person: who(r), cost: r.cost ?? '' }),
      'costs-users': r => credit({ category: services, person: who(r), credits: r.credits ?? '' }),
      'costs-policies': r => credit({ item: r.policy || '', category: services, credits: r.credits ?? '', cost: r.cost ?? '', currency: f.currency || '' })
    };
    if (RULES[type]) f.rows.forEach(RULES[type]);
  });
  return T;
}

// Output CSV. A cell that starts like a formula is neutralized.
// For Excel in a language with decimal commas: { separator: ';', decimal: ',' }.
// What the page may keep of a file. A list with personal columns is cut down to the columns that are read.
export const contentToKeep = (f, content) => f.schema?.partial ? writeCsv(f.rows.map(r => Object.fromEntries(f.schema.columns.map(c => [c.names[0], r[c.id]])))) || f.schema.columns.map(c => c.names[0]).join(',') : content;
export function writeCsv(rows, { separator = ',', decimal = '.' } = {}) {
  if (!rows.length) return '';
  const columns = Object.keys(rows[0]);
  const cell = v => { if (typeof v === 'number') return String(v).replace('.', decimal); let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",;\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return '\uFEFF' + [columns.join(separator), ...rows.map(r => columns.map(k => cell(r[k])).join(separator))].join('\r\n') + '\r\n';
}
