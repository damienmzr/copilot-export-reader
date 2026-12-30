// Writes docs/dictionary.md from the schemas.
import fs from 'node:fs';
import { schemas } from './schemas.mjs';
const TYPES = { integer: 'integer', number: 'number', date: 'date', 'date-us': 'date, month first', 'date-registry': 'date', 'date-local': 'date, in the order of the console language', text: 'text', person: 'person', identifier: 'identifier', boolean: 'yes or no' };
const cell = s => String(s || '').replace(/\|/g, '\\|'), names = list => (list || []).map(n => `\`${cell(n)}\``).join(' or ');
const row = c => `| ${names(c.names)} | ${names(c.names_fr)} | ${TYPES[c.type]} | ${cell(c.meaning)} | ${cell(c.note)} |`;
const section = s => `## ${s.order}. ${s.title}

- **Where**: ${s.console}, ${s.path}
- **File**: \`${s.file}\`
- **One row**: ${s.grain}
- **Who is in it**: ${s.population}
- **Period**: ${s.period.text}
- **Freshness**: ${s.freshness}
- **Documentation**: ${s.learn}
${s.verified.englishHeaders ? `- **English headers**: ${s.verified.englishHeaders}\n` : ''}
| Column | French name, if different | Type | Meaning | Note |
|---|---|---|---|---|
${s.columns.map(row).join('\n')}

**Pitfalls**

${s.pitfalls.map(p => `- ${p}`).join('\n')}
`;
fs.mkdirSync(new URL('../docs/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../docs/dictionary.md', import.meta.url), `# Dictionary of the exports\n\nGenerated from \`schemas/\`. Recorded in a French-language tenant on December 29, 2026. Microsoft changes these files without notice: check your own headers.\n\n${schemas.map(section).join('\n')}`);
console.log('docs/dictionary.md written');
