// Every sentence the interface can show: used by the tests, and to start a new language.
//   node tools/language.mjs de     lists what is missing in lang/de.json
import fs from 'node:fs';
import { schemas } from './schemas.mjs';
const root = new URL('../', import.meta.url), read = p => fs.readFileSync(new URL(p, root), 'utf8');

export function sentences() {
  const found = new Set(), files = fs.readdirSync(new URL('src/', root), { recursive: true }).map(p => 'src/' + p.replace(/\\/g, '/'));
  for (const file of files.filter(p => p.endsWith('.js'))) for (const m of read(file).matchAll(/\b(?:t|tx)\(\s*'((?:[^'\\]|\\.)*)'/g)) found.add(m[1].replace(/\\'/g, "'"));
  for (const m of read('src/page.html').matchAll(/data-t="([^"]+)"/g)) found.add(m[1]);
  for (const s of schemas) for (const x of [s.title, s.console, s.path, s.grain, s.population, s.period.text, s.freshness, ...s.pitfalls, ...s.columns.flatMap(c => [c.meaning, c.note])]) if (x) found.add(x);
  return found;
}
export const missing = code => { const file = new URL(`lang/${code}.json`, root), known = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}; return { missing: [...sentences()].filter(x => !known[x]), unused: Object.keys(known).filter(x => !sentences().has(x)) }; };

const code = process.argv[2];
if (code && process.argv[1]?.endsWith('language.mjs')) console.log(JSON.stringify(Object.fromEntries(missing(code).missing.map(x => [x, ''])), null, 2));
