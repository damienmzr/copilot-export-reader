import test from 'node:test';
import assert from 'node:assert/strict';
import { inflateRawSync, crc32 } from 'node:zlib';
import { writeXlsx, columnLetter, excelDay } from '../src/xlsx.js';

// Reads the ZIP through its index, as Excel does.
function unzip(bytes) {
  const b = Buffer.from(bytes), end = b.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1')), files = {}; let p = b.readUInt32LE(end + 16);
  for (let n = b.readUInt16LE(end + 10); n--;) {
    const size = b.readUInt32LE(p + 20), name = b.toString('utf8', p + 46, p + 46 + b.readUInt16LE(p + 28)), at = b.readUInt32LE(p + 42), from = at + 30 + b.readUInt16LE(at + 26), raw = inflateRawSync(b.subarray(from, from + size));
    assert.equal(crc32(raw), b.readUInt32LE(p + 16), name); assert.equal(raw.length, b.readUInt32LE(p + 24)); files[name] = raw.toString('utf8'); p += 46 + b.readUInt16LE(p + 28);
  }
  return files;
}
const columns = [{ title: 'Name', get: r => r.name }, { title: 'name', get: r => r.name }, { title: 'Day', type: 'date', get: r => r.day }, { title: 'Credits', type: 'number', get: r => r.credits, bar: true }];
const rows = [{ name: '=1+1', day: '2026-12-29', credits: 12.5 }, { name: 'A & <B>\u0001 é 😀 \ud800', day: null, credits: 0 }, { name: '', day: 'unknown', credits: null }];

test('workbook: columns and dates as Excel counts them', () => {
  assert.deepEqual([0, 25, 26, 701, 702].map(columnLetter), ['A', 'Z', 'AA', 'ZZ', 'AAA']);
  assert.deepEqual(['1970-01-01', '2026-12-29', '2024-02-29'].map(excelDay), [25569, 46385, 45351]);
});

test('workbook: a formula stays a text, dates and numbers are real ones, empty cells stay empty', async () => {
  const files = unzip(await writeXlsx([{ name: 'One', title: 'One', notes: ['Source'], columns, rows }])), sheet = files['xl/worksheets/sheet1.xml'], words = [...files['xl/sharedStrings.xml'].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(m => m[1]);
  assert.ok(!sheet.includes('<f>')); assert.ok(words.includes('=1+1')); assert.ok(words.includes('A &amp; &lt;B&gt; é 😀 '));
  assert.match(sheet, /<c r="C5" s="4"><v>46385<\/v>/); assert.match(sheet, /<c r="D5" s="2"><v>12.5<\/v>/); assert.match(sheet, /<c r="D6" s="2"><v>0<\/v>/);
  assert.ok(!sheet.includes('r="A7"') && !sheet.includes('r="D7"')); assert.match(files['xl/tables/table1.xml'], /ref="A4:D7"/); assert.match(files['xl/tables/table1.xml'], /name="name 2"/);
});

test('workbook: sheet names that Excel accepts, all different', async () => {
  const names = ['A/B:C?', 'a b c ', 'x'.repeat(40), 'x'.repeat(41)], files = unzip(await writeXlsx(names.map(name => ({ name, title: name, columns, rows })))), found = [...files['xl/workbook.xml'].matchAll(/<sheet name="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(found.map(n => n.toLowerCase())).size, 4); assert.ok(found.every(n => n.length <= 31 && !/[\[\]:*?\/\\]/.test(n)));
});
