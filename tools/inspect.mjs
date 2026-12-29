// Reads a folder of real exports and prints only types, counts and alerts: no name, no value.
//   node tools/inspect.mjs <folder>
import fs from 'node:fs';
import path from 'node:path';
import { readExport, cleanTables } from '../src/reader.js';
import { schemas } from './schemas.mjs';

const folder = process.argv[2];
const files = fs.readdirSync(folder).filter(n => /\.csv$/i.test(n)).map(n => readExport(schemas, n, fs.readFileSync(path.join(folder, n), 'utf8'), fs.statSync(path.join(folder, n)).mtime.toISOString().slice(0, 10)));
for (const f of files) {
  console.log(`${f.schema?.id ?? 'NOT RECOGNIZED'} | ${f.rows.length} rows | by ${f.method ?? '?'}, ${f.style ?? ''} | names hidden: ${f.hidden} | ${f.period.start} > ${f.period.end}, ${f.period.source.text}`);
  for (const a of f.alerts) console.log('   ', a.level, a.text, a.vars?.n ?? '');
}
console.log('Tables:', Object.entries(cleanTables(files)).map(([name, rows]) => `${name} ${rows.length}`).join(', '));
