// The Excel workbook: what the exports say once linked together, one topic per sheet, in the language of the page.
// Free texts (instructions, descriptions, file names) stay out: they can contain names that nothing replaces.
import { t } from './i18n.js';
import { profile, isActive, isUsed, indicators, creditCategory, ORIGINS, HARNESSES, PROFILES } from './reader.js';
import { config, state, fileOf, personName, activeRows, sourceText, visibleFiles, countedFiles, assigned } from './base.js';
import { everyone, allAgents, findPerson, agentName, appsOf, isShared, platform, elementName, elementOwner, environmentName, typeName, itemStatus, environmentKind, gigabytes, storedIn } from './links.js';
import { KINDS_OF_ITEM } from './platform.js';
import { palette, share } from './look.js';
import { inkOn } from './swarm.js';
import { statusOf, ownerOf, publishedBy } from './sheet.js';
import { RULES } from './views/priorities.js';
import { writeXlsx } from './xlsx.js';

const yesNo = v => v == null ? null : v ? t('Yes') : t('No');
const from = (...files) => files.filter(Boolean).map(sourceText).join(' · ');
const fact = (title, get, type = 'text', more) => ({ title, get, type, ...more });
const nameOf = user => personName(user, findPerson(user)?.name);

function apart(type, name, columns) {
  const f = fileOf(type); if (!f || everyone().matched.includes(f)) return null;
  return { name, rows: f.rows, notes: [from(f)], columns: [fact(t('Person'), r => personName(r.user, r.name)), ...columns, fact(t('Last activity'), r => r.lastActivity, 'date')] };
}

const SHEETS_OF = {
  summary() {
    const list = indicators(countedFiles(), { licenses: assigned(), regularDays: config.regularDays, sharedAgentUsers: config.sharedAgentUsers }).filter(i => 'value' in i);
    return { name: t('Summary'), rows: list, columns: [
      fact(t('Indicator'), i => t(i.title)), { title: t('Value'), type: i => i.unit === '%' ? 'percent' : Number.isInteger(i.value) ? 'integer' : 'number', get: i => i.unit === '%' && i.value != null ? i.value / 100 : i.value, width: 14 },
      fact(t('Unit'), i => i.unit === '%' ? '' : t(i.unit)), fact(t('Detail'), i => t(i.detail.text, i.detail.vars), 'text', { width: 120 }), fact(t('Source'), i => sourceText(i.source), 'text', { width: 90 })] };
  },
  priorities(tones) {
    const rows = Object.values(RULES).flatMap(rule => {
      const files = rule.needs.map(fileOf); if (files.some(f => !f)) return [];
      const r = rule.read(files, tones); if (!r || (r.list && !r.list.length)) return [];
      return [{ title: t(rule.title), value: r.value ?? r.list.length, percent: r.format === share, after: r.after, facts: (r.facts || []).filter(Boolean).join(' · '), names: r.list?.map(x => x.name || t('Unnamed')).join(', '), source: from(...files) }];
    });
    return { name: t('Priorities'), rows, columns: [fact(t('To look at'), r => r.title), { title: t('Value'), type: r => r.percent ? 'percent' : 'integer', get: r => r.percent ? r.value / 100 : r.value, width: 12 }, fact(t('Out of'), r => r.after), fact(t('Detail'), r => r.facts, 'text', { width: 62 }), fact(t('Agents or elements concerned'), r => r.names, 'text', { width: 90 }), fact(t('Source'), r => r.source, 'text', { width: 117 })] };
  },
  people(tones) {
    const { rows, matched, excluded } = everyone(), apps = p => p.apps.filter(a => a.inPeriod).map(a => t(a.name));
    return { name: t('People'), rows: [...rows].sort((a, b) => (b.prompts || 0) - (a.prompts || 0)), notes: [from(...matched), excluded.length && t('Not matched, because people are written differently: {list}.', { list: excluded.map(f => t(f.schema.title)).join(' · ') }), t('Microsoft states that this data is not meant to evaluate a person.')], columns: [
      fact(t('Person'), p => personName(p.user, p.name)), !state.hideNames && rows.some(p => p.name) && fact(t('Account'), p => p.user), new Set(rows.map(p => p.domain)).size > 1 && fact(t('Domain'), p => p.domain), rows.some(p => p.department) && fact(t('Department'), p => p.department), fact(t('License'), p => yesNo(p.licensed)), fact(t('Profile'), p => { const kind = profile(p, config); return kind && t(kind); }),
      fact(t('Active days'), p => p.activeDays, 'integer'), fact(t('Prompts'), p => p.prompts, 'integer', { bar: tones.usage }), fact(t('Apps'), p => apps(p).length || null, 'integer'), fact(t('Apps used'), p => apps(p).join(' · ')), fact(t('Agents used'), p => p.agents, 'integer'), fact(t('Agent responses'), p => p.responses, 'integer'),
      fact(t('Billable Copilot Studio credits'), p => p.credits, 'number'), fact(t('Cowork credits'), p => p.serviceCredits, 'number'), fact(t('Cowork tasks'), p => p.tasks, 'integer'), fact(t('Searches'), p => p.searches, 'integer'), fact(t('Last activity'), p => p.lastActivity, 'date')] };
  },
  agents(tones) {
    const rows = [...allAgents()].sort((a, b) => (b.responses || 0) - (a.responses || 0) || (b.credits || 0) - (a.credits || 0)), listed = rows.some(a => a.registry), of = a => a.registry || {};
    return { name: t('Agents'), rows, notes: [from(...['agents-agents', 'pp-agents', 'pp-users', 'registry-agents'].map(fileOf)), t('Where a report does not know the agent, the cell stays empty.')], columns: [
      fact(t('Name'), agentName), fact(t('Type'), a => a.kind === 'automation' ? t('Automation') : t('Agent')), fact(t('Origin'), a => t(ORIGINS[a.origin])), fact(t('Harness'), a => a.harness && t(HARNESSES[a.harness])), fact(t('Used in the period'), a => yesNo(isUsed(a))), fact(t('Used by several people'), a => a.users == null ? null : yesNo(isShared(a))),
      fact(t('People'), a => a.users, 'integer'), fact(t('Responses'), a => a.responses, 'integer', { bar: tones.agents }), fact(t('Billed credits'), a => a.credits, 'number', { bar: tones.credits }), fact(t('Non-billed credits'), a => a.nonBilled, 'number'), fact(t('Category'), a => a.category && t(a.category)), fact(t('Environment'), a => a.environments.join(', ')),
      ...(listed ? [fact(t('Status'), a => statusOf(of(a))), fact(t('Owner'), a => ownerOf(of(a))), fact(t('Published by'), a => publishedBy(of(a))), fact(t('Channels'), a => (of(a).channel || '').split(';').filter(Boolean).join(', ')), fact(t('With instructions'), a => a.registry ? yesNo(!!of(a).instructions) : null),
        fact(t('People it is shared with'), a => of(a).sharedUsers, 'integer'), fact(t('Groups it is shared with'), a => of(a).sharedGroups, 'integer'), fact(t('Created on'), a => of(a).createdOn, 'date'), fact(t('Changed on'), a => of(a).modifiedOn, 'date')] : []),
      fact(t('Last activity'), a => a.lastActivity, 'date'), fact(t('Agent ID'), a => of(a).titleId || a.id.replace(/^\w+:/, ''))] };
  },
  links(tones) {
    const rows = allAgents().flatMap(a => a.people.map(p => ({ a, ...p }))).sort((a, b) => (b.measured || b.responses || 0) - (a.measured || a.responses || 0));
    return { name: t('People and agents'), rows, notes: [from(...[['pp-users', 'measured'], ['agents-pairs', 'responses']].filter(([, id]) => rows.some(r => r[id] != null)).map(([type]) => fileOf(type)))], columns: [fact(t('Person'), r => nameOf(r.user)), fact(t('Agent'), r => agentName(r.a)), fact(t('Origin'), r => t(ORIGINS[r.a.origin])), fact(t('Billable credits'), r => r.credits, 'number', { bar: tones.credits }), fact(t('Measured credits'), r => r.measured, 'number'), rows.some(r => r.responses != null) && fact(t('Responses'), r => r.responses, 'integer')] };
  },
  // An export that could not join the sheet of people keeps its own.
  agentUsers: tones => apart('agents-users', t('Agents used'), [fact(t('Agents used'), r => r.agentCount, 'integer'), fact(t('Responses'), r => r.responses, 'integer', { bar: tones.agents })]),
  cowork: tones => apart('cowork-users', t('Cowork'), [fact(t('Tasks'), r => r.tasks, 'integer', { bar: tones.usage }), fact(t('Active days'), r => r.activeDays, 'integer')]),
  search: tones => apart('search-users', t('Searches'), [fact(t('Searches'), r => r.searches, 'integer', { bar: tones.usage })]),
  spending: tones => apart('costs-users', t('Credits per person'), [fact(t('Credits'), r => r.credits, 'number', { bar: tones.credits }), fact(t('Limit'), r => r.limit, 'number'), fact(t('Sessions'), r => r.sessions, 'integer')]),
  apps(tones) {
    const f = fileOf('copilot-users'), chat = fileOf('chat-users'), lists = [appsOf('copilot-users'), appsOf('chat-users')], names = [...new Set(lists.flat().map(a => a.name))], of = (i, name) => lists[i].find(a => a.name === name)?.rows, kind = r => profile({ ...r, active: isActive(r, f.period) }, config), n = f && activeRows(f).length;
    return { name: t('Apps'), rows: names, notes: [from(f, chat), t('People who used the app at least once. The export gives no volume per app.')], columns: [fact(t('App'), x => t(x)),
      ...(f ? [fact(t('With a license'), x => of(0, x)?.length, 'integer', { bar: tones.usage }), { title: t('Share of active licenses'), type: 'percent', get: x => of(0, x) && n ? of(0, x).length / n : null }, ...PROFILES.slice(1).map(p => ({ title: t(p), type: 'integer', get: x => of(0, x)?.filter(r => kind(r) === p).length }))] : []), chat && fact(t('Without a license'), x => of(1, x)?.length, 'integer')] };
  },
  credits(tones) {
    const f = fileOf('pp-agents'), column = (title, id) => f.rows.some(r => r[id]) && fact(title, r => r[id]);
    return f && { name: t('Credits'), rows: f.rows, notes: [from(f)], columns: [fact(t('Name'), r => r.agent), fact(t('Category'), r => t(creditCategory(r))), fact(t('Billed feature'), r => r.feature), column(t('Product'), 'product'), column(t('Channel'), 'channel'), fact(t('Environment'), r => r.environment), column(t('AI model'), 'model'), column(t('Knowledge source'), 'knowledge'), column(t('Tool'), 'tool'), fact(t('Billed credits'), r => r.credits, 'number', { bar: tones.credits }), fact(t('Non-billed credits'), r => r.nonBilled, 'number')] };
  },
  days(tones) {
    const f = fileOf('pp-environments');
    return f && { name: t('Credits per day'), rows: f.rows, notes: [from(f)], columns: [fact(t('Date'), r => r.date, 'date'), fact(t('Environment'), r => r.environment), fact(t('Prepaid credits'), r => r.prepaid, 'number', { bar: tones.credits }), fact(t('Pay-as-you-go credits'), r => r.payg, 'number'), fact(t('Allocated capacity'), r => r.allocated, 'integer')] };
  },
  services(tones) {
    const f = fileOf('costs-services');
    return f && { name: t('Microsoft 365 services'), rows: f.rows, notes: [from(f), t('Your Microsoft invoices are authoritative.')], columns: [fact(t('Service'), r => r.service), fact(t('People'), r => r.users, 'integer'), fact(t('Sessions'), r => r.sessions, 'integer'), fact(t('Credits'), r => r.credits, 'number', { bar: tones.credits }), fact(t('Estimated cost'), r => r.cost, 'number'), fact(t('Currency'), r => r.currency), fact(t('Last activity'), r => r.lastActivity, 'date')] };
  },
  sessions(tones) {
    const f = fileOf('costs-sessions');
    return f && { name: t('Sessions'), rows: f.rows, notes: [from(f)], columns: [fact(t('Date'), r => r.date, 'date'), fact(t('Service'), r => r.service), fact(t('Person'), r => r.user && nameOf(r.user)), fact(t('Primary model'), r => r.model), fact(t('Estimated cost'), r => r.cost, 'number', { bar: tones.credits })] };
  },
  limits(tones) {
    const f = fileOf('costs-policies');
    return f && { name: t('Spending limits'), rows: f.rows, notes: [from(f)], columns: [fact(t('Limit'), r => r.policy), fact(t('Credits'), r => r.credits, 'number'), fact(t('Credits allowed'), r => r.limit, 'integer'), { title: t('Share used'), type: 'percent', get: r => r.usedShare == null ? null : r.usedShare / 100, bar: tones.credits }, fact(t('Status'), r => r.status)] };
  },
  registry(tones) {
    const f = fileOf('registry-users');
    return f && { name: t('Registry sessions'), rows: [...f.rows].sort((a, b) => (b.sessions || 0) - (a.sessions || 0)), notes: [from(f)], columns: [fact(t('Person'), r => nameOf(r.user)), fact(t('Agents used'), r => r.agentCount, 'integer'), fact(t('Sessions'), r => r.sessions, 'integer', { bar: tones.agents }), fact(t('Last activity'), r => r.lastActivity, 'date')] };
  },
  hosted() {
    const f = fileOf('apps');
    return f && { name: t('Hosted apps'), rows: f.rows, notes: [from(f)], columns: [fact(t('App'), r => r.app), fact(t('Status'), r => r.status), fact(t('Owner'), r => r.user && nameOf(r.user)), fact(t('Location'), r => r.location), fact(t('Created on'), r => r.createdOn, 'date'), fact(t('Created by'), r => r.createdBy && nameOf(r.createdBy)), fact(t('Created in'), r => r.createdIn), fact(t('Changed on'), r => r.modifiedOn, 'date'), fact(t('Changed by'), r => r.modifiedBy && nameOf(r.modifiedBy))] };
  },
  elements(tones) {
    const f = fileOf('pp-inventory'), rows = platform().items;
    return f && { name: 'Power Platform', rows, notes: [from(f, rows.some(x => x.credits != null) && fileOf('pp-agents'))], columns: [fact(t('Name'), elementName), fact(t('Type'), x => typeName(x.type)), fact(t('Environment'), x => environmentName(x.environment)), fact(t('Environment type'), x => x.environment?.type && environmentKind(x.environment.type)), fact(t('Managed environment'), x => yesNo(x.environment?.managed)), fact(t('Environment group'), x => x.environment?.group), fact(t('Region'), x => x.environment?.region), fact(t('Status'), x => x.status && itemStatus(x.status)), fact(t('Owner'), elementOwner),
      fact(t('Connectors'), x => x.connectors.join(', ')), rows.some(x => x.credits != null) && fact(t('Billed credits'), x => x.credits, 'number', { bar: tones.credits }), rows.some(x => x.requests != null) && fact(t('Requests'), x => x.requests, 'integer', { bar: tones.usage }), fact(t('Created on'), x => x.createdOn, 'date'), fact(t('Created by'), x => x.createdBy && personName(x.creator || x.createdBy, x.createdBy)), fact(t('Changed on'), x => x.modifiedOn, 'date'), fact(t('Element ID'), x => x.id)] };
  },
  environments(tones) {
    const rows = platform().environments, has = field => rows.some(e => e[field] != null), part = k => e => e.storage?.[k] == null ? null : gigabytes(e.storage[k]);
    return !(has('type') || has('storage') || has('requests')) ? null : { name: t('Environments'), rows, notes: [from(...['pp-inventory', 'pp-environments', 'pp-storage', 'pp-requests-users', 'pp-requests-services', 'pp-requests-flows'].map(fileOf)), has('storage') && t('Storage: last day of the export. The default environment only counts what exceeds its included storage.')].filter(Boolean), columns: [fact(t('Environment'), environmentName), fact(t('Type'), e => e.type && environmentKind(e.type)), fact(t('Managed environment'), e => yesNo(e.managed)), fact(t('Environment group'), e => e.group), fact(t('Region'), e => e.region), ...(has('type') ? [...Object.entries(KINDS_OF_ITEM).map(([k, name]) => fact(t(name), e => e.items.filter(x => x.kind === k).length, 'integer')), fact(t('Elements'), e => e.items.length, 'integer', { bar: tones.agents })] : []),
      has('credits') && fact(t('Billed credits'), e => e.credits, 'number', { bar: tones.credits }), has('allocated') && fact(t('Allocated credits'), e => e.allocated, 'integer'), ...(has('storage') ? [fact(t('Storage, GB'), e => e.storage && gigabytes(storedIn(e)), 'number'), fact(t('Database, GB'), part('database'), 'number'), fact(t('Files, GB'), part('file'), 'number'), fact(t('Logs, GB'), part('log'), 'number')] : []), has('requests') && fact(t('Requests'), e => e.requests, 'integer', { bar: tones.usage }), fact(t('Environment ID'), e => e.id.replace(/^name:.*/, ''))] };
  },
  requests(tones) {
    const f = fileOf('pp-requests-users'), rows = platform().callers;
    return f && { name: t('Power Automate requests'), rows, notes: [from(f)], columns: [fact(t('Person'), c => nameOf(c.user || c.id)), fact(t('Requests'), c => c.requests, 'integer', { bar: tones.usage }), fact(t('Days'), c => c.days, 'integer'), fact(t('Busiest day'), c => c.peak, 'integer'), fact(t('Daily limit'), c => c.limit || null, 'integer')] };
  },
  sources() {
    const rows = visibleFiles().filter(f => f.schema);
    return { name: t('Sources'), rows, columns: [fact(t('Report'), f => t(f.schema.title)), fact(t('Admin center'), f => t(f.schema.console)), fact(t('Start of the period'), f => f.period.start, 'date'), fact(t('End of the period'), f => f.period.end, 'date'), fact(t('Period'), f => f.schema.family === 'inventory' ? '' : f.period.certain ? t('certain') : t('to confirm')), fact(t('Rows'), f => f.rows.length, 'integer'),
      fact(t('Checks'), f => f.whole ? t('Whole organization only') : f.alerts.filter(a => a.level !== 'info').map(a => t(a.text, a.vars)).join(' · '), 'text', { width: 90 }), fact(t('File'), f => f.name)] };
  }
};

// The sheets that have something to say, in this order. An export that was not added leaves its sheet out.
export function workbookSheets() {
  const tones = palette(), privacy = state.hideNames ? t('People are replaced with a number, valid for this session only.') : t('People are in clear text. Select “Hide names” before you share these files.');
  return Object.entries(SHEETS_OF).flatMap(([id, read]) => { const s = read(tones); return s?.rows.length ? [{ ...s, id, title: s.name, columns: s.columns.filter(Boolean), notes: [state.sample && t('Fictional data'), ...(s.notes || []), ['summary', 'people', 'links', 'agents', 'sessions', 'registry', 'hosted', 'agentUsers', 'cowork', 'search', 'spending', 'elements', 'requests'].includes(id) && privacy].filter(Boolean) }] : []; });
}
export async function buildWorkbook(sheets = workbookSheets()) {
  const { header, usage } = config.colors, title = [config.title || t('Copilot usage'), config.organization, state.domain].filter(Boolean).join(' · '), end = state.files.filter(f => f.schema).map(f => f.period.end || '').sort().at(-1);
  if (sheets[0]) sheets[0].title = title;
  return { name: `${['copilot', state.domain, state.sample ? 'example' : end || 'export'].filter(Boolean).join('-')}.xlsx`, bytes: await writeXlsx(sheets, { header, onHeader: inkOn(header), bars: usage, title }) };
}
