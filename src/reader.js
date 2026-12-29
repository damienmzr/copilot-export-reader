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
  if ((m = s.match(/^(\d{1,2})([/.])(\d{1,2})[/.](\d{4})/))) {
    const a = +m[1], b = +m[3], year = +m[4], us = kind === 'date-us' || / [AP]M$/i.test(s);
    if (m[2] === '.') return { date: toIso(year, b, a) };                 // dots are always day first
    const monthFirst = a <= 12 && (us || b > 12 || (style === 'en' && kind !== 'date-registry'));
    const bothWays = a <= 12 && b <= 12 && a !== b && !us, registry = kind === 'date-registry';
    return { date: monthFirst ? toIso(year, a, b) : toIso(year, b, a), doubtful: bothWays && !registry, swappable: bothWays && registry };
  }
  const n = normalize(s).replace(/[.,]/g, ' ').replace(/ +/g, ' ');
  if ((m = n.match(/(\d{1,2})(?:er)? ([a-z]+) (\d{4})/)) && MONTHS[m[2]]) return { date: toIso(+m[3], MONTHS[m[2]], +m[1]) };
  if ((m = n.match(/([a-z]+) (\d{1,2}) (\d{4})/)) && MONTHS[m[1]]) return { date: toIso(+m[3], MONTHS[m[1]], +m[2]) };
  return { date: null, unreadable: true };
}

export const isHidden = v => /^[0-9A-F]{32}$/i.test(v) || (!/[@\s]/.test(v) && v.length >= 40 && /^[\w+/=-]+$/.test(v));

// ---------- files

export const allNames = c => [...c.names, ...(c.names_fr || [])];

// Looks for the schema by its headers, then by the file name and the number of columns.
export function recognize(schemas, headers, fileName) {
  const n = headers.map(normalize); let best = null;
  for (const schema of schemas) {
    const required = schema.columns.filter(c => !c.optional);
    const place = schema.columns.map(c => n.findIndex(x => allNames(c).some(name => normalize(name) === x)));
    const missing = schema.columns.filter((c, i) => !c.optional && place[i] < 0), unknown = headers.filter((x, i) => x && !place.includes(i));
    const share = 1 - missing.length / required.length, score = share - unknown.length / (n.length * 4 || 1);
    if (share >= 0.75 && (!best || score > best.score)) best = { schema, place, score, method: 'headers', missing: missing.map(c => c.names[0]), unknown };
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
  if (p.origin === 'column') {
    const end = rows.map(r => r[p.end]).filter(Boolean).sort().at(-1), days = Math.max(0, ...rows.map(r => r[p.column] || 0));
    if (end && days) return period(addDays(end, 1 - days), end, true, msg(tx('read in the file')));
  }
  if (p.origin === 'dates') {
    const d = rows.map(r => r[p.column]).filter(Boolean).sort();
    if (d.length) {
      const days = p.daysPattern && (m = fileName.match(new RegExp(p.daysPattern))) ? +m[1] : 0;
      if (days && modifiedOn && daysBetween(d.at(-1), modifiedOn) >= 0) return period(addDays(modifiedOn, -days), modifiedOn, false, msg(tx('{days} days from the file name, ending on the file date'), { days }));
      return period(d[0], d.at(-1), false, msg(tx('from the first to the last day with consumption')));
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
  const csv = parseCsv(content), found = recognize(schemas, csv.headers, name), alerts = [];
  const alert = (level, text, vars) => alerts.push({ level, text, vars });
  if (!found) {
    alert('error', csv.headers.length > 1 ? tx('Export not recognized: its columns match no known file.') : tx('This file is not a readable CSV.'));
    return { name, schema: null, headers: csv.headers, rows: [], alerts, period: { ...NO_PERIOD } };
  }
  const { schema, place } = found, same = (names, i) => (names || []).some(x => normalize(x) === normalize(csv.headers[place[i]]));
  // The language of the headers settles the meaning of the comma.
  const style = schema.columns.some((c, i) => place[i] >= 0 && same(c.names_fr, i) && !same(c.names, i)) ? 'fr' : 'en';
  if (found.method === 'position') alert('warning', tx('Recognized by its file name and number of columns, not by its headers. Check the column order before you use the numbers.'));
  if (found.missing.length) alert('warning', tx('Expected columns not found: {list}. Microsoft may have changed the export.'), { list: found.missing.join(', ') });
  if (found.unknown.length) alert('info', tx('Unknown columns, ignored: {list}.'), { list: found.unknown.join(', ') });
  if (csv.openQuote) alert('error', tx('The file ends in the middle of a cell: incomplete download.'));

  let doubtful = 0, unreadable = 0, shifted = 0; const currencies = new Set();
  const read = {
    number(o, c, v) {
      o[c.id] = parseNumber(v, style); if (o[c.id] === null && !isEmpty(v)) unreadable++;
      if (c.id === 'cost' && /\$|€|£|USD|EUR/.test(v || '')) currencies.add(/€|EUR/.test(v) ? 'EUR' : /£/.test(v) ? 'GBP' : 'USD');
    },
    date(o, c, v) {
      const d = parseDate(v, c.type, style); o[c.id] = d.date;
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
    if (!period.end) alert('warning', tx('Unknown period: enter it before you read the numbers.'));
    else if (!period.certain) alert('info', tx('Period to confirm: {source}.'), { source: period.source });
  }
  const people = schema.columns.filter(c => c.type === 'person').map(c => c.id), names = rows.flatMap(o => people.map(k => o[k]).filter(Boolean));
  const hidden = names.length ? (names.every(isHidden) ? 'yes' : names.some(isHidden) ? 'partly' : 'no') : null;
  return { name, schema, method: found.method, style, separator: csv.separator, headers: csv.headers, rows, alerts, period, hidden, currency: [...currencies][0] || null };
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
  const add = (id, title, type, compute, advice) => {
    const source = latest[type] || null;
    list.push({ id, title, type, advice, source, ...(source?.rows.length ? compute(source, source.rows) : { missing: source ? tx('This file is empty.') : null }) });
  };
  const active = f => f.rows.filter(r => isActive(r, f.period));
  add('active', tx('Active Copilot users'), 'copilot-users', (f, rows) => {
    const n = active(f).length;
    return licenses ? { value: wholePercent(n, licenses), unit: '%', detail: msg(tx('{n} active for {licenses} assigned licenses'), { n, licenses }) }
      : { value: n, unit: tx('people'), detail: msg(tx('out of {rows} in the table, former licenses included. Enter your assigned licenses to get a rate.'), { rows: rows.length }) };
  }, tx('Compare with the previous month, never with the Copilot Dashboard.'));
  add('regularity', tx('Regularity'), 'copilot-users', f => {
    const a = active(f);
    return { value: median(a.map(r => r.activeDays || 0)), unit: tx('active days'), detail: msg(tx('median of the {n} active people'), { n: a.length }) };
  }, tx('A low median calls for use cases, not for more licenses.'));
  add('unused', tx('Licenses without usage'), 'copilot-users', (f, rows) => ({
    value: rows.length - active(f).length, unit: tx('people'),
    detail: licenses ? msg(tx('without activity in the period, former licenses included. The table counts {rows} people for {licenses} assigned licenses.'), { rows: rows.length, licenses }) : msg(tx('without activity in the period, former licenses included'))
  }), tx('Check that the license is still assigned before you take it back.'));
  add('candidates', tx('Candidates for a license'), 'chat-users', (f, rows) => ({
    value: rows.filter(r => (r.activeDays || 0) >= regularDays).length, unit: tx('people'),
    detail: msg(tx('without a license, with at least {days} active days. You can change this threshold.'), { days: regularDays })
  }), tx('Compare this number with the licenses without usage.'));
  add('shared', tx('Agents that are really shared'), 'agents-agents', (f, rows) => ({
    value: rows.filter(a => (a.activeLicensed || 0) + (a.activeUnlicensed || 0) >= sharedAgentUsers).length, unit: tx('agents'),
    detail: msg(tx('with at least {n} people, out of {total} active agents'), { n: sharedAgentUsers, total: rows.length })
  }), tx('An agent with a single user is a personal tool.'));
  add('studio-credits', tx('Credits of agents and automations'), 'pp-agents', (f, rows) => {
    const g = groupBy(rows, creditCategory, ['credits']);
    return { value: sum(rows, 'credits'), unit: tx('billed credits'), parts: CATEGORIES.map(c => ({ name: c, value: g.find(x => x.group === c)?.credits || 0 })), detail: msg('Copilot Studio, Power Automate') };
  }, tx('An automation consumes without anyone clicking: look at it first.'));
  add('service-credits', tx('Credits of Microsoft 365 services'), 'costs-services', (f, rows) => ({
    value: sum(rows, 'credits'), unit: tx('credits'),
    detail: msg(tx('estimated cost {cost} {currency}. Cowork and app hosting included.'), { cost: sum(rows, 'cost'), currency: rows.find(r => r.currency)?.currency || '' })
  }), tx('Your Microsoft invoices are authoritative, not this estimate.'));
  add('concentration', tx('Concentration'), 'pp-agents', (f, rows) => {
    const g = groupBy(rows, r => r.agentId || r.agent, ['credits']).sort((a, b) => b.credits - a.credits), total = sum(rows, 'credits');
    if (!total) return { value: 0, unit: tx('billed credits'), detail: msg(tx('nothing to split in this period')) };
    return { value: wholePercent(sum(g.slice(0, 3), 'credits'), total), unit: '%', detail: msg(tx('of billed credits come from the top 3, out of {n}'), { n: g.filter(x => x.credits > 0).length }) };
  }, tx('Check these three first. The monthly limit of an agent does not stop the flows it calls.'));
  return list;
}

// The same notion counted by several reports: what explains the gap sits next to the number.
const PEOPLE = tx('Active people'), EXCHANGES = tx('Exchanges'), WORK = tx('Sessions and tasks'), AGENTS = tx('Active agents'), CREDITS = tx('Credits');
export function compareReports(files) {
  const topics = [];
  const put = (topic, file, value, what) => {
    let x = topics.find(y => y.topic === topic); if (!x) topics.push(x = { topic, measures: [] });
    x.measures.push({ file, value, what });
  };
  const RULES = {
    'copilot-users'(f, r, n) { put(PEOPLE, f, n, tx('with a Copilot license, all apps')); put(EXCHANGES, f, sum(r, 'prompts'), tx('prompts sent by people with a license')); },
    'chat-users'(f, r, n) { put(PEOPLE, f, n, tx('without a license, in Copilot Chat')); put(EXCHANGES, f, sum(r, 'prompts'), tx('prompts sent without a license')); },
    'agents-users'(f, r) { put(PEOPLE, f, r.length, tx('on an agent, in Copilot Chat, Word, Excel or PowerPoint')); put(EXCHANGES, f, sum(r, 'responses'), tx('responses received from agents')); },
    'registry-users'(f, r) { put(PEOPLE, f, r.length, tx('on an agent, every surface')); put(WORK, f, sum(r, 'sessions'), tx('sessions with agents')); },
    'cowork-users'(f, r) { put(PEOPLE, f, r.filter(x => x.tasks > 0).length, tx('on Cowork')); put(WORK, f, sum(r, 'tasks'), tx('Cowork tasks, scheduled ones included')); },
    'agents-agents'(f, r) { put(EXCHANGES, f, sum(r, 'responses'), tx('responses sent by agents')); put(AGENTS, f, r.length, tx('in Copilot Chat, Word, Excel or PowerPoint')); },
    'pp-agents'(f, r) { put(CREDITS, f, sum(r, 'credits'), tx('billed credits, Copilot Studio and Power Automate')); put(AGENTS, f, new Set(r.filter(x => creditCategory(x) === CATEGORIES[0]).map(x => x.agentId || x.agent)).size, tx('Copilot Studio agents with credits, billed or not')); },
    'pp-users'(f, r) { put(PEOPLE, f, distinct(r.filter(x => x.user && !/^0{8}-/.test(x.userId || '')), 'user'), tx('identified on a Copilot Studio agent')); put(CREDITS, f, sum(r, 'credits'), tx('billable credits linked to a person')); },
    'pp-environments'(f, r) { put(CREDITS, f, sum(r, 'prepaid') + sum(r, 'payg'), tx('prepaid and pay-as-you-go, all environments')); },
    'costs-services'(f, r) { put(CREDITS, f, sum(r, 'credits'), tx('Microsoft 365 services billed by usage')); put(WORK, f, sum(r, 'sessions'), tx('sessions billed by usage')); },
    'costs-users'(f, r) { put(PEOPLE, f, r.filter(x => x.credits > 0).length, tx('with credits in Cost Management')); put(CREDITS, f, sum(r, 'credits'), tx('Microsoft 365 services, per person')); },
    'costs-sessions'(f, r) { put(WORK, f, distinct(r, 'session'), tx('distinct sessions, all models')); },
    'costs-policies'(f, r) { put(CREDITS, f, sum(r, 'credits'), tx('Microsoft 365 services, per spending policy')); }
  };
  for (const f of files) if (f.schema) RULES[f.schema.id]?.(f, f.rows, f.rows.filter(r => isActive(r, f.period)).length);
  return topics;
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
export function peopleTable(files) {
  const latest = latestByType(files), base = latest['copilot-users'] || latest['chat-users'], people = new Map(), matched = [], excluded = [];
  if (!base) return { rows: [], matched, excluded };
  const form = f => { const r = f.rows.find(x => x.user); return r ? nameForm(r.user) : null; }, reference = form(base);
  const add = (type, action) => {
    const f = latest[type]; if (!f?.rows.length) return;
    if (form(f) !== reference) { excluded.push(f); return; }
    matched.push(f);
    for (const r of f.rows) {
      if (!r.user) continue;
      const k = r.user.toLowerCase();
      if (!people.has(k)) people.set(k, { user: r.user, name: null, licensed: null, active: null, activeDays: null, prompts: null, agents: null, responses: null, credits: null, serviceCredits: null, tasks: null, searches: null, lastActivity: null, apps: [], agentCredits: [] });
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
  add('pp-users', (o, r) => { o.credits = (o.credits || 0) + (r.credits || 0); if (r.agent) o.agentCredits.push({ name: r.agent, credits: r.credits || 0, measured: r.measured || 0 }); });
  return { rows: [...people.values()], matched, excluded };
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
  const T = { sources: [], usage_people: [], usage_apps: [], agents: [], agents_people: [], credits: [] };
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
export function writeCsv(rows) {
  if (!rows.length) return '';
  const columns = Object.keys(rows[0]);
  const cell = v => { if (typeof v === 'number') return String(v); let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return '\uFEFF' + [columns.join(','), ...rows.map(r => columns.map(k => cell(r[k])).join(','))].join('\r\n') + '\r\n';
}
