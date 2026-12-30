import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as R from '../src/reader.js';
import { readSettings, mergeSettings } from '../src/settings.js';
import { schemas } from '../tools/schemas.mjs';

const TODAY = '2026-12-29';
const folder = language => new URL(`../examples/csv/${language}/`, import.meta.url);
const load = language => fs.readdirSync(folder(language)).map(n => R.readExport(schemas, n, fs.readFileSync(new URL(n, folder(language)), 'utf8'), TODAY));
const FILES = { en: load('en'), fr: load('fr') };
const type = (files, id) => files.find(f => f.schema?.id === id);
const says = (f, pattern) => f.alerts.some(a => pattern.test(a.text));

for (const [language, files] of Object.entries(FILES)) {
  test(`${language}: every sample export is recognized by its headers, one schema each, no wrong alert`, () => {
    assert.equal(files.length, schemas.length);
    assert.equal(new Set(files.map(f => f.schema?.id)).size, schemas.length);
    assert.ok(files.every(f => f.method === 'headers'));
    assert.deepEqual(files.filter(f => f.alerts.some(a => a.level === 'error')).map(f => f.schema.id), ['agents-pairs']);
    assert.ok(files.every(f => !says(f, /unreadable|no certain order|right number of cells/)));
  });
  test(`${language}: registry dates all fall inside the period`, () => {
    assert.ok(type(files, 'registry-users').rows.every(r => r.lastActivity >= '2026-11-30' && r.lastActivity <= TODAY));
  });
  test(`${language}: per agent and per environment tell the same total, categories split it`, () => {
    const perAgent = R.sum(type(files, 'pp-agents').rows, 'credits'), days = type(files, 'pp-environments').rows, perEnvironment = R.sum(days, 'prepaid') + R.sum(days, 'payg');
    assert.ok(Math.abs(perAgent - perEnvironment) < 0.5);
    const i = R.indicators(files).find(x => x.id === 'studio-credits');
    assert.ok(Math.abs(i.parts.reduce((s, p) => s + p.value, 0) - i.value) < 1e-6);
  });
}

test('English and French consoles give the same numbers', () => {
  const values = files => R.indicators(files, { licenses: 240 }).map(i => [i.id, i.value]);
  assert.deepEqual(values(FILES.en), values(FILES.fr));
  const policies = files => type(files, 'costs-policies').rows.map(r => [r.credits, r.cost, r.limit, r.usedShare]);
  assert.deepEqual(policies(FILES.en), policies(FILES.fr));
});

test('reference numbers of the sample', () => {
  const f = type(FILES.en, 'copilot-users'), active = f.rows.filter(r => R.isActive(r, f.period));
  assert.equal(active.length, 205); assert.equal(f.rows.length, 250); assert.equal(R.sum(f.rows, 'prompts'), 20553);
  assert.deepEqual(R.profileCounts(f).map(p => p.value), [45, 57, 77, 71]);
  assert.deepEqual(R.indicators(FILES.en, { licenses: 240 }).map(i => i.value).map(v => +v.toFixed(2)), [85, 12, 45, 139, 41, 18, 58482.83, 77297.3, 57]);
  assert.equal(R.peopleTable(FILES.en).rows.length, 622);
});

test('numbers: French, English, currency, invisible marks', () => {
  const cases = [['4,20', 'fr', 4.2], ['4,20 $US', 'fr', 4.2], ['2\u202F450', 'fr', 2450], ['\u200E10\u00A0000\u200E crédits', 'fr', 10000], ['2,450', 'fr', 2.45], ['1.234,5', 'fr', 1234.5],
    ['2,450', 'en', 2450], ['1,234.5', 'en', 1234.5], ['$1,234.50', 'en', 1234.5], ['13%', 'en', 13], ['-4.5', 'en', -4.5], ['0', 'en', 0], ["'-", 'en', null], ['abc', 'en', null]];
  for (const [written, style, expected] of cases) assert.equal(R.parseNumber(written, style), expected, written);
});

test('dates: every form seen so far', () => {
  const cases = [['2026-12-28T10:11:12.1234567Z', 'date', '2026-12-28'], ['12/7/2026 12:00:00 AM', 'date-us', '2026-12-07'], ['14 déc. 2026', 'date', '2026-12-14'], ['Dec 14, 2026', 'date', '2026-12-14'],
    ['lundi 2 nov. 2026', 'date', '2026-11-02'], ['Monday, November 2, 2026', 'date', '2026-11-02'], ['28/12/2026 07:22:34', 'date-registry', '2026-12-28'], ['02.11.2026', 'date', '2026-11-02'], ['2026-02-31', 'date', null]];
  for (const [written, kind, expected] of cases) assert.equal(R.parseDate(written, kind).date, expected, written);
  assert.ok(R.parseDate('soon').unreadable);
  assert.equal(R.parseDate('05/03/2026', 'date', 'fr').date, '2026-03-05'); assert.equal(R.parseDate('05/03/2026', 'date', 'en').date, '2026-05-03'); assert.ok(R.parseDate('05/03/2026').doubtful);
});

test('agents: usage and credits are linked by name, people by the credit export', () => {
  const list = R.agentsTable(FILES.en), find = name => list.filter(a => a.name === name), [hr] = find('HR Questions');
  assert.equal(list.length, 32 + 5 + 9);                                                                      // 32 agents used, 5 automations billed, 9 only in the registry
  assert.equal(find('HR Questions').length, 1); assert.deepEqual([hr.users, hr.responses, hr.credits, hr.matchedByName], [182, 2412, 9244, true]);
  assert.ok(list.filter(a => a.kind === 'automation').every(a => a.users === null && a.credits > 0));
  assert.ok(Math.abs(R.sum(list, 'credits') - R.sum(type(FILES.en, 'pp-agents').rows, 'credits')) < 1e-6);
  assert.equal(new Set(list.flatMap(a => a.people.map(p => p.user))).size, 194);
  assert.ok(Math.abs(list.reduce((s, a) => s + R.sum(a.people, 'credits') + a.unidentified, 0) - R.sum(type(FILES.en, 'pp-users').rows, 'credits')) < 1e-6);
  assert.ok(list.every(a => R.sum(a.people, 'credits') <= (a.credits || 0)));                             // the sample stays believable
  const p = R.peopleTable(FILES.en).rows.find(x => x.agentCredits.length > 1); assert.ok(p.agentCredits.every(c => list.some(a => a.name === c.name && a.people.some(q => q.user === p.user))));
});

test('agents: two agents with the same name are never merged, unidentified use is kept apart, the pairs report is read', () => {
  const make = (id, rows) => ({ schema: { id }, period: { end: TODAY }, rows }), used = (agentId, agent) => ({ agentId, agent, activeLicensed: 1, responses: 2 }), cost = (agentId, agent, credits) => ({ agentId, agent, credits, product: 'Copilot Studio', feature: 'Agent action' });
  const twins = R.agentsTable([make('agents-agents', [used('T_1', 'Help'), used('T_2', 'Help')]), make('pp-agents', [cost('9', 'Help', 5)])]);
  assert.equal(twins.length, 3); assert.ok(twins.every(a => !a.matchedByName)); assert.deepEqual(twins.map(a => a.origin), ['unknown', 'unknown', 'studio']);   // one of the two runs on Copilot Studio, nobody knows which
  // One agent in two environments: one line, both credits. Two of the same name in one environment: apart, but known as Copilot Studio.
  const at = (environment, ...x) => ({ ...cost(...x), environment, environmentId: environment }), copied = R.agentsTable([make('agents-agents', [{ ...used('T_1', 'Help'), creator: 'Agent created by user' }]), make('pp-agents', [at('Test', '8', 'Help', 5), at('Production', '9', 'Help', 7)]), make('pp-users', [{ agentId: '9', agent: 'Help', user: 'x@example.test', userId: '1', credits: 7 }])]);
  assert.equal(copied.length, 1); assert.deepEqual([copied[0].origin, copied[0].harness, copied[0].credits, copied[0].environments.length, copied[0].people.length], ['studio', 'standard', 12, 2, 1]);
  const both = R.agentsTable([make('agents-agents', [{ ...used('T_1', 'Help'), creator: 'Agent created by user' }]), make('pp-agents', [at('Test', '8', 'Help', 5), at('Test', '9', 'Help', 7)])]);
  assert.equal(both.length, 3); assert.deepEqual([both[0].origin, both[0].harness, both[0].credits], ['studio', 'standard', null]);
  // Renamed in the period: the rows of each name go to the agent of that name.
  const renamed = R.agentsTable([make('agents-agents', [used('T_1', 'Help V1'), used('T_2', 'Help V2')]), make('pp-agents', [at('Test', '7', 'Help V1', 1), at('Production', '9', 'Help V1', 5), at('Production', '9', 'Help V2', 7)]), make('pp-users', [{ agentId: '9', agent: 'Help V2', user: 'x@example.test', userId: '1', credits: 7 }])]);
  assert.deepEqual(renamed.map(a => [a.name, a.origin, a.credits, a.people.length]), [['Help V1', 'studio', 6, 0], ['Help V2', 'studio', 7, 1]]);
  assert.equal(R.agentsTable([make('agents-agents', [used('T_1', 'Help')]), make('pp-agents', [cost('8', 'Help', 5), cost('9', 'Help', 5)])]).length, 3);
  const [a] = R.agentsTable([make('agents-agents', [used('T_1', 'Help')]), make('pp-agents', [cost('9', 'Help', 5)]), make('agents-pairs', [{ agentId: 'T_1', user: 'x@example.test', responses: 7 }]),
    make('pp-users', [{ agentId: '9', user: 'X@example.test', userId: '1', credits: 2, measured: 3 }, { agentId: '9', user: 'nobody', userId: '00000000-0000', credits: 4 }])]);
  assert.deepEqual(a.people, [{ user: 'X@example.test', credits: 2, measured: 3, responses: 7 }]); assert.equal(a.unidentified, 4);
  assert.deepEqual(R.agentsTable([]), []);
});

const registry = (dates, name = 'active_users_2026-12-29_120544.csv') => R.readExport(schemas, name, `User Principal Name,Total Agents Used,Total Sessions,Last Activity Date\n${dates.map(d => `a@example.test,1,1,${d}`).join('\n')}\n`, TODAY);
test('registry: swapped day and month are put back when the period proves it', () => {
  assert.equal(registry(['2026-02-12']).rows[0].lastActivity, '2026-12-02');
  assert.equal(registry(['2026-11-12'], 'active_users_2026-12-20_120544.csv').rows[0].lastActivity, '2026-12-11');
  assert.equal(registry(['12/07/2026 07:22:34']).rows[0].lastActivity, '2026-12-07');                    // month first
  assert.equal(registry(['28/12/2026 07:22:34', '2026-02-12'], 'renamed.csv').rows[1].lastActivity, '2026-12-02');
  const both = registry(['2026-11-12'], 'active_users_2026-12-11_120544.csv');
  assert.equal(both.rows[0].lastActivity, '2026-11-12'); assert.ok(says(both, /read both ways/));
});

test('periods', () => {
  const p = id => type(FILES.en, id).period;
  assert.deepEqual([p('copilot-users').start, p('copilot-users').end, p('copilot-users').certain], ['2026-11-30', '2026-12-27', true]);
  assert.equal(p('agents-agents').start, '2026-11-30');
  assert.equal(p('costs-services').start, '2026-12-01'); assert.equal(p('costs-services').certain, false);
  const name = 'EntitlementConsumptionTenantPerAgentDetailsReport_MCSMessages_30.csv', content = fs.readFileSync(new URL(name, folder('en')), 'utf8');
  assert.equal(R.readExport(schemas, name.replace('_30', '_90 (1)'), content, TODAY).period.start, '2026-10-01');
  assert.equal(R.readExport(schemas, 'renamed.csv', content, TODAY).period.end, null);
});

test('empty, cut, unknown export, one column more or less', () => {
  const header = 'User ID,Display name,Total searches,Last activity date (UTC)\n', read = (content, name = 'x.csv') => R.readExport(schemas, name, content, TODAY);
  const dashes = type(FILES.en, 'agents-pairs'); assert.ok(says(dashes, /dash/)); assert.equal(dashes.rows.length, 0);
  assert.equal(read('a,b,c\n1,2,3\n').schema, null); assert.equal(read('').schema, null);
  assert.ok(says(read(header), /only has its headers/));
  const more = read('Department,' + header + 'HR,a,b,3,"Nov 2, 2026"\n'); assert.equal(more.rows[0].searches, 3); assert.ok(says(more, /Unknown columns/));
  assert.ok(says(read(header + '"a,b,3'), /incomplete download/));
  const position = read('A,B,C,D,E,F,G\n1,Bot,x,4,5,60,Dec 14 2026\n', 'DeclarativeAgents_Agents_30_2026-12-29T09-10-02.csv'); assert.equal(position.method, 'position'); assert.equal(position.rows[0].responses, 60);
});

test('saved again by a French Excel: semicolons and decimal commas', () => {
  const f = R.readExport(schemas, 'M365AIConsumptionByResource.csv', 'Service or agent;Active users;Session count;Total credits used;Spend;Currency;Last activity date\nCopilot Cowork;1;3;420,50;4,20;USD;2026-12-28T10:00:00\n', TODAY);
  assert.equal(f.rows[0].credits, 420.5);
});

test('credit categories', () => {
  const feature = 'Text and generative AI tools (basic)';
  assert.equal(R.creditCategory({ product: 'Power Automate', feature }), 'Automations');
  assert.equal(R.creditCategory({ product: 'Copilot Studio', feature }), 'AI tools, caller not specified');
  assert.equal(R.creditCategory({ product: 'Copilot Studio', feature: 'Agent action' }), 'Agents');
});

test('indicators invent nothing when a file is missing', () => {
  assert.equal(R.indicators([]).length, 9); assert.ok(R.indicators([]).every(i => !('value' in i)));
});

test('two windows of the same report: only the most recent is used', () => {
  const now = type(FILES.en, 'agents-agents'), before = { ...now, period: { start: '2026-10-01', end: '2026-10-30' } };
  assert.equal(R.latestByType([now, before])['agents-agents'].period.end, TODAY);
});

test('clean tables: pseudonyms, a source on every row, no address', () => {
  const tables = R.cleanTables(FILES.en, { alias: R.pseudonymizer() });
  for (const [name, rows] of Object.entries(tables)) { assert.ok(rows.length, name); assert.ok(rows.every(r => r.source_id), name); }
  assert.ok(!Object.values(tables).map(R.writeCsv).join('').includes('@'));
  assert.ok(R.cleanTables(FILES.en).credits.some(r => String(r.person).includes('@')));
  assert.ok(tables.credits.every(r => r.date === '' || /^\d{4}-\d{2}-\d{2}$/.test(r.date)));
});

test('output CSV: neutralized formula, quotes, same content when read again', () => {
  const csv = R.writeCsv([{ a: '=1+1', b: 'x,"y"', c: -2.5 }]);
  assert.deepEqual(R.parseCsv(csv).rows[0], ["'=1+1", 'x,"y"', '-2.5']);
});

test('origin of an agent without the registry: the same in both languages, never guessed', () => {
  for (const files of [FILES.en, FILES.fr]) {
    const count = R.groupBy(R.agentsTable(files.filter(f => f.schema.id !== 'registry-agents')), 'origin', []).reduce((o, g) => ({ ...o, [g.group]: g.rows }), {});
    assert.deepEqual(count, { studio: 5, builder: 18, microsoft: 3, org: 6, automation: 5 });
  }
  const from = (creator, more) => R.originOf({ id: 'usage:T_1', kind: 'agent', creator, category: null, sources: [], ...more });
  assert.equal(from('Agent created by your organization'), 'org'); assert.equal(from('Agent created by user', { category: R.CATEGORIES[0] }), 'studio');
  assert.equal(from('Agent created by user', { id: 'usage:SP_1' }), 'unknown'); assert.equal(from(null), 'unknown'); assert.equal(from('Agent créé par Microsoft Corporation'), 'microsoft');
});

test('agent registry: names the tool, brings the owner and the instructions, changes no number', () => {
  for (const files of [FILES.en, FILES.fr]) {
    const list = R.agentsTable(files), before = R.agentsTable(files.filter(f => f.schema.id !== 'registry-agents')), numbers = l => l.map(a => [a.name, a.users, a.responses, a.credits, a.harness]);
    assert.deepEqual(numbers(list.filter(R.isUsed)), numbers(before)); assert.ok(before.every(R.isUsed));
    assert.equal(new Set(list.map(a => a.id)).size, list.length);
    assert.equal(list.filter(a => !R.isUsed(a)).length, 9);                                                // the second entry of the first agent is not added
    assert.ok(list.filter(a => !R.isUsed(a)).every(a => (R.instructionsOf(a.registry) || a.origin === 'partner') && a.responses === null));
    assert.deepEqual(R.groupBy(list, 'origin', []).reduce((o, g) => ({ ...o, [g.group]: g.rows }), {}), { studio: 5, builder: 19, sharepoint: 1, foundry: 1, microsoft: 3, org: 6, partner: 6, automation: 5 });
    const used = list.filter(a => a.kind === 'agent'), [first] = used; assert.ok(used.every(a => a.registry));
    assert.deepEqual([first.registry.publisherType, R.platformOf(first.registry)], ['LOB', 'studio']); assert.ok(R.instructionsOf(first.registry) && first.registry.owner);   // two entries, one agent
    assert.equal(used.filter(a => a.matchedById).length, 4); assert.ok(!list.find(a => a.name === 'Researcher').registry.owner);
    assert.deepEqual(R.actionsOf(used[1].registry), ['ServiceNow']); assert.deepEqual(R.actionsOf(first.registry), []);
    assert.equal(type(files, 'registry-agents').period.end, TODAY);
  }
  assert.equal(R.instructionsOf({ instructions: "$[file('a.txt')]" }), null); assert.equal(R.instructionsOf({ instructions: '$[a] then more' }), '$[a] then more');
});

test('agent registry in numbers: every split adds up to the same agents', () => {
  for (const files of [FILES.en, FILES.fr]) {
    const facts = R.registryFacts(R.agentsTable(files), TODAY), sizes = split => Object.fromEntries(split.map(([id, list]) => [id, list.length])), add = split => split.reduce((s, [, list]) => s + list.length, 0);
    assert.equal(facts.all.length, 41); assert.equal(type(files, 'registry-agents').rows.length, 42);                  // one agent has two entries
    assert.deepEqual(sizes(facts.publishers), { users: 25, org: 7, third: 6, microsoft: 3 }); assert.equal(facts.inHouse.length, 32);
    for (const split of [facts.publishers, facts.origins, facts.statuses]) assert.equal(add(split), 41);
    assert.equal(add(facts.tools), 32); assert.equal(add(facts.owners) + facts.noOwner.length, 32);
    assert.deepEqual([facts.thirdParties.length, facts.thirdParties[0][0], facts.thirdParties[0][1].length], [5, 'Planiscope SAS', 2]);
    assert.equal(facts.months.length, 12); assert.equal(facts.months.at(-1)[0], '2026-12');
  }
  const one = more => ({ registry: { publisherType: 'Shared', createdOn: '2026-12-10', modifiedOn: '2026-05-01', ...more } }), few = R.registryFacts([one({ publisher: 'A' }), one({}), one({ publisherType: 'ThirdParty', publisher: 'B' }), one({ publisherType: '' }), { registry: null }], TODAY);
  assert.deepEqual([few.all.length, few.inHouse.length, few.noOwner.length, few.old.length, few.recent.length, few.publishers.length], [4, 2, 1, 2, 2, 3]);   // a third party without owner is not “no owner”
  assert.equal(R.registryFacts([], null).all.length, 0);
});

test('agent registry: IDs win over names, the most recent file is used, older exports are read', () => {
  const make = (id, rows, end = TODAY) => ({ schema: { id }, period: { end }, rows }), used = (agentId, agent) => ({ agentId, agent, activeLicensed: 1, responses: 2 }), cost = (agentId, agent, credits) => ({ agentId, agent, credits, product: 'Copilot Studio', feature: 'Agent action' }), entry = (titleId, botId, platform, more) => ({ titleId, botId, platform, publisherType: 'Shared', ...more });
  const table = (...registry) => R.agentsTable([make('agents-agents', [used('T_1', 'Help')]), make('pp-agents', [cost('9', 'Help', 5)]), ...registry]);
  assert.equal(table().length, 1);
  assert.equal(table(make('registry-agents', [entry('T_1', null, 'Agent Builder in Microsoft 365 Copilot')])).length, 2);   // same name, another tool
  assert.equal(table(make('registry-agents', [entry('T_1', '8', 'Copilot Studio')])).length, 2);                         // same name, another agent
  const renamed = R.agentsTable([make('agents-agents', [used('T_1', 'New name')]), make('pp-agents', [cost('AB', 'Old name', 5)]), make('registry-agents', [entry('t_1', 'ab', 'Copilot Studio')])]);
  assert.equal(renamed.length, 1); assert.ok(renamed[0].matchedById); assert.equal(renamed[0].credits, 5);
  const [a] = table(make('registry-agents', [entry('T_1', '9', 'Copilot Studio', { status: 'Draft' })], '2026-10-01'), make('registry-agents', [entry('T_1', '9', 'Copilot Studio', { status: 'Available' })])); assert.equal(a.registry.status, 'Available');
  assert.equal(R.agentsTable([make('registry-agents', [entry('T_5', 'b5', 'Copilot Studio'), entry('T_6', 'B5', 'Copilot Studio'), entry('T_7', null, 'SharePoint')])]).length, 2);
  const shared = entry('T_5', 'b5', 'Copilot Studio', { instructions: 'Purpose', status: 'Draft' }), published = entry('T_6', 'B5', '', { publisherType: 'LOB', instructions: "$[file('a.txt')]", status: 'Available' });
  for (const rows of [[shared, published], [published, shared]]) { const [one, ...rest] = R.agentsTable([make('registry-agents', rows)]); assert.deepEqual([rest.length, one.id, one.origin, one.registry.instructions, one.registry.status], [0, 'registry:T_6', 'studio', 'Purpose', 'Available']); }   // the order in the file does not matter
  const f = type(FILES.en, 'registry-agents'), alone = R.cleanTables([f], { alias: R.pseudonymizer() }).agents_registry; assert.ok(alone.length === f.rows.length && !JSON.stringify(alone).includes('Purpose'));
  assert.ok(!says(f, /not found|Unknown columns/));
});

test('harness of a Copilot Studio agent: read from the billed feature, never guessed', () => {
  for (const files of [FILES.en, FILES.fr]) assert.deepEqual(R.agentsTable(files).map(a => a.harness).filter(Boolean).sort(), ['copilot', 'standard', 'standard', 'standard', 'standard']);
  const from = (feature, origin = 'studio') => R.harnessOf({ origin, details: feature ? [{ feature }] : [] });
  assert.equal(from('Process Agent'), 'copilot'); assert.equal(from('Generative answer'), 'standard'); assert.equal(from('App'), null); assert.equal(from(null), null); assert.equal(from('Generative answer', 'org'), null);
});

test('settings of an earlier version: read from a config.json or a saved page, cleaned', () => {
  const now = JSON.parse(fs.readFileSync(new URL('../config.json', import.meta.url), 'utf8')), tabs = now.tabs, tiles = now.tiles, take = saved => mergeSettings(now, saved, tabs, tiles);
  const logo = 'data:image/png;base64,AAAA', saved = { title: 'Contoso', logo, licenses: 300, colors: { header: '#0a2540', usage: 'red', other: '#000000' }, tabs: ['overview', 'licenses', 'compare'], tiles: ['prompts'], hideNames: false };
  const page = `<script type="application/json" id="config">${JSON.stringify(saved)}</script><script>alert(1)</script>`;
  assert.deepEqual(readSettings(page), saved); assert.deepEqual(readSettings(JSON.stringify(saved)), saved);
  for (const wrong of ['', 'a;b', '[1]', 'null', '<html></html>']) assert.equal(readSettings(wrong), null);
  const next = take(saved); assert.deepEqual([next.title, next.logo, next.licenses, next.hideNames], ['Contoso', logo, 300, false]);
  assert.deepEqual(next.colors, { ...now.colors, header: '#0a2540' }); assert.deepEqual(next.tabs, ['overview', 'adoption']); assert.deepEqual(next.tiles, tiles);
  assert.deepEqual(take({ logo: 'https://example.com/a.png', licenses: 'many', regularDays: 0, agentIcons: { A: 'javascript:1' }, tabs: 'x', unknown: 1 }), now);
  assert.deepEqual(take(now), now);
});

test('CSV for Excel: separator and decimal of the language, formulas neutralized', () => {
  assert.equal(R.writeCsv([{ a: 1.5, b: 'x;y', c: '=1+1' }], { separator: ';', decimal: ',' }), '\uFEFFa;b;c\r\n1,5;"x;y";\'=1+1\r\n');
});

test('display level: kept from saved settings, an unknown one is ignored', () => {
  assert.equal(mergeSettings({ display: 'visual' }, { display: 'figures' }, [], []).display, 'figures');
  for (const display of ['huge', 3, null]) assert.equal(mergeSettings({ display: 'classic' }, { display }, [], []).display, 'classic');
});

test('memory and logo background: only a real yes or no is read from saved settings', () => {
  const next = mergeSettings({ keep: false, logoOnWhite: false }, { keep: true, logoOnWhite: 'yes' }, [], []);
  assert.equal(next.keep, true); assert.equal(next.logoOnWhite, false);
});

test('directory: departments join the people of the reports, personal columns are left out', () => {
  const people = R.peopleTable(FILES.en).rows; assert.equal(people.length, 622);
  assert.equal(new Set(people.map(p => p.department).filter(Boolean)).size, 8); assert.ok(people.some(p => !p.department));
  assert.deepEqual([...new Set(people.map(p => p.domain))].sort(), ['example.test', 'subsidiary.test']);
  const raw = 'userPrincipalName,displayName,jobTitle,department,telephoneNumber,streetAddress\r\nA@x.test,Ann,Buyer,Legal,+33 1 00 00 00 00,1 Secret Street\r\nb@x.test,Bob,,,,\r\n', f = R.readExport(schemas, 'any name.csv', raw, TODAY);
  assert.equal(f.schema.id, 'directory'); assert.equal(f.alerts.length, 0);
  const kept = R.contentToKeep(f, raw), again = R.readExport(schemas, 'any name.csv', kept, TODAY);
  assert.ok(!/Secret|\+33|Buyer|Ann/.test(kept)); assert.deepEqual(again.rows, f.rows);
  for (const headers of ['Nom d’utilisateur principal;Direction', 'User principal name,Department']) assert.equal(R.readExport(schemas, 'x.csv', `${headers}\r\na@x.test${headers.includes(';') ? ';' : ','}Legal\r\n`, TODAY).schema?.id, 'directory');
  const usage = FILES.en.find(x => x.schema.id === 'copilot-users'), hidden = { ...f, rows: [{ user: '0123456789ABCDEF0123456789ABCDEF', department: 'Legal' }] };
  assert.ok(R.peopleTable([usage, hidden]).excluded.includes(hidden)); assert.equal(R.domainOf('0123456789ABCDEF0123456789ABCDEF'), null);
});
