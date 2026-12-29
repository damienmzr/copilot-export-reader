import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as R from '../src/reader.js';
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
  assert.deepEqual(R.compareReports(FILES.en).map(t => t.measures.map(m => m.value)), R.compareReports(FILES.fr).map(t => t.measures.map(m => m.value)));
  const policies = files => type(files, 'costs-policies').rows.map(r => [r.credits, r.cost, r.limit, r.usedShare]);
  assert.deepEqual(policies(FILES.en), policies(FILES.fr));
});

test('reference numbers of the sample', () => {
  const f = type(FILES.en, 'copilot-users'), active = f.rows.filter(r => R.isActive(r, f.period));
  assert.equal(active.length, 205); assert.equal(f.rows.length, 250); assert.equal(R.sum(f.rows, 'prompts'), 20553);
  assert.deepEqual(R.profileCounts(f).map(p => p.value), [45, 57, 77, 71]);
  assert.deepEqual(R.indicators(FILES.en, { licenses: 240 }).map(i => i.value).map(v => +v.toFixed(2)), [85, 12, 45, 139, 18, 58482.83, 77297.3, 57]);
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
  assert.equal(R.indicators([]).length, 8); assert.ok(R.indicators([]).every(i => !('value' in i)));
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
