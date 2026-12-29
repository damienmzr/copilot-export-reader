import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { missing } from '../tools/language.mjs';

for (const file of fs.readdirSync(new URL('../lang/', import.meta.url))) {
  const code = file.replace('.json', '');
  test(`${code}: every sentence is translated, none is left over`, () => assert.deepEqual(missing(code), { missing: [], unused: [] }));
  test(`${code}: placeholders match the English sentence`, () => {
    const holes = s => [...new Set(s.match(/\{\w+\}/g) || [])].sort().join();
    for (const [english, translated] of Object.entries(JSON.parse(fs.readFileSync(new URL('../lang/' + file, import.meta.url), 'utf8')))) assert.equal(holes(translated), holes(english), english);
  });
}
