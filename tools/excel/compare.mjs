// Compares what Excel loaded with what the page reads. Prints differences, never the content of a file.
import fs from 'node:fs';
import path from 'node:path';
import { readExport, indicators } from '../../src/reader.js';
import { schemas } from '../schemas.mjs';

const [mode, folder, json] = process.argv.slice(2), excel = JSON.parse(fs.readFileSync(json, 'utf8').replace(/^\uFEFF/, ''));
const files = fs.readdirSync(folder).filter(n => /\.csv$/i.test(n)).map(n => readExport(schemas, n, fs.readFileSync(path.join(folder, n), 'utf8'), fs.statSync(path.join(folder, n)).mtime.toISOString().slice(0, 10)));
let wrong = 0;
const report = (name, problems) => { if (problems.length) wrong++; console.log(problems.length ? 'DIFFERENT' : 'ok       ', name, problems.join(' ; ')); };

if (mode === 'measures') {
  const list = indicators(files);
  for (const m of JSON.parse(fs.readFileSync(new URL('../../powerquery/measures.json', import.meta.url), 'utf8'))) {
    const expected = list.find(i => i.id === m.indicator).value, value = m.indicator === 'concentration' ? Math.round(excel[m.indicator] * 100) : excel[m.indicator];
    report(m.name, typeof value === 'number' && Math.abs(value - expected) < 0.01 ? [] : ['not the same value']);
  }
} else {
  const serial = d => Math.round(Date.parse(d + 'T00:00:00Z') / 864e5) + 25569;   // Excel day number
  for (const s of schemas) {
    const loaded = excel[s.id] || { error: 'not loaded in Excel' }, rows = files.filter(f => f.schema?.id === s.id).flatMap(f => f.rows), problems = [];
    if (loaded.error) problems.push(loaded.error);
    else {
      if (loaded.rows !== rows.length && !(rows.length === 0 && loaded.rows <= 1)) problems.push(`rows ${loaded.rows} against ${rows.length}`);
      for (const c of s.columns) {
        const column = loaded.columns.find(x => x.id === c.id), values = rows.map(r => r[c.id]).filter(v => v != null);
        if (!column) { problems.push('missing ' + c.id); continue; }
        if (column.filled !== values.length) problems.push(`${c.id}: ${column.filled} filled against ${values.length}`);
        const sum = c.type.startsWith('date') ? values.reduce((a, d) => a + serial(d), 0) : ['integer', 'number'].includes(c.type) ? values.reduce((a, b) => a + b, 0) : null;
        if (sum != null && Math.abs(sum - column.sum) > 0.02) problems.push(`${c.id}: different sum`);
      }
    }
    report(`${s.id}, ${rows.length} rows`, problems);
  }
}
console.log(wrong ? `${wrong} difference(s)` : 'Excel and the page give the same results'); process.exitCode = wrong ? 1 : 0;
