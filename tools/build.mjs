// Assembles one page, with no dependency and no network access.
//   node tools/build.mjs [your-config.json] [output.html]
//   node tools/build.mjs [your-config.json] sharepoint      the same page, as a module of the SharePoint web part
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { schemas } from './schemas.mjs';

const root = new URL('../', import.meta.url);
const read = p => fs.readFileSync(new URL(p, root), 'utf8').replace(/\r\n/g, '\n');
const [configFile = new URL('config.json', root), output = new URL('dist/copilot-export-reader.html', root)] = process.argv.slice(2);

// 1. The code. All files share one scope, in the order of their imports. Two files cannot use the same top-level name.
const order = [];
function follow(file) {
  if (order.includes(file)) return;
  for (const m of read(file).matchAll(/^import .* from '(.+)';/gm)) follow(path.posix.join(path.posix.dirname(file), m[1]));
  if (!order.includes(file)) order.push(file);
}
follow('src/app.js');

const owners = new Map();
const code = order.map(file => {
  const source = read(file);
  for (const m of source.matchAll(/^(?:export )?(?:async )?(?:const|let|function) (\w+)/gm)) {
    if (owners.has(m[1])) throw new Error(`"${m[1]}" exists in ${owners.get(m[1])} and in ${file}: rename one of them.`);
    owners.set(m[1], file);
  }
  return `// ${file}\n` + source.replace(/^import .*\n/gm, '').replace(/^export (?=const|function|async)/gm, '');
}).join('\n');
new vm.Script(code);                                              // a syntax error stops the build
if (/<\/script/i.test(code)) throw new Error('</script in the code');

// 2. The configuration. What your file leaves out comes from config.json. A logo given by its path is embedded.
const defaults = JSON.parse(read('config.json')), chosen = JSON.parse(fs.readFileSync(configFile, 'utf8'));
const config = { ...defaults, ...chosen, colors: { ...defaults.colors, ...chosen.colors } };
const embed = (what, file) => {
  if (!file || file.startsWith('data:')) return file;
  const type = { '.png': 'png', '.jpg': 'jpeg', '.jpeg': 'jpeg', '.webp': 'webp', '.svg': 'svg+xml' }[path.extname(file).toLowerCase()];
  if (!type) throw new Error(`${what}: png, jpg, webp or svg.`);
  return `data:image/${type};base64,${fs.readFileSync(file).toString('base64')}`;
};
config.logo = embed('Logo', config.logo);
for (const list of ['icons', 'agentIcons']) config[list] = Object.fromEntries(Object.entries(config[list] || {}).map(([name, file]) => [name, embed(`Icon ${name}`, file)]));

// 3. The page.
const folder = name => fs.readdirSync(new URL(name, root)).sort();
const json = o => JSON.stringify(o).replace(/</g, '\\u003c');
const fonts = folder('src/fonts/').filter(n => n.endsWith('.woff2')).map(n => `@font-face{font-family:Outfit;font-weight:${n.match(/\d{3}/)[0]};src:url(data:font/woff2;base64,${fs.readFileSync(new URL('src/fonts/' + n, root)).toString('base64')}) format("woff2")}`).join('');
const data = {
  version: JSON.parse(read('package.json')).version,
  schemas,
  dictionaries: Object.fromEntries(folder('lang/').map(n => [n.replace('.json', ''), JSON.parse(read('lang/' + n))])),
  examplesDate: '2026-12-29',
  examples: Object.fromEntries(folder('examples/csv/').map(language => [language, folder(`examples/csv/${language}/`).map(name => ({ name, content: fs.readFileSync(new URL(`examples/csv/${language}/${name}`, root), 'utf8') }))]))
};
const html = read('src/page.html').replace('/*SIGNATURE*/', () => `data:image/png;base64,${fs.readFileSync(new URL('src/signature.png', root)).toString('base64')}`).replace('/*STYLE*/', () => fonts + read('src/style.css')).replace('/*CONFIG*/', () => json(config)).replace('/*DATA*/', () => json(data)).replace('/*SCRIPT*/', () => code);
if (output === 'sharepoint') {
  // SharePoint blocks scripts written inside a page: the code becomes a function of the web part, given the window of its frame.
  const without = html.replace(/<script type="module">[\s\S]*<\/script>/, ''), target = new URL('sharepoint/src/webparts/copilotDashboard/page.ts', root);
  fs.writeFileSync(target, `/* eslint-disable */\n// @ts-nocheck\n// Written by tools/build.mjs. Do not edit.\nexport const html: string = ${JSON.stringify(without)};\nexport function run(window: any): void {\nconst { document, navigator, location } = window;\n${code}\n}\n`);
  console.log(`sharepoint/src/webparts/copilotDashboard/page.ts: ${Math.round(fs.statSync(target).size / 1024)} KB`);
  process.exit();
}
fs.mkdirSync(new URL('dist/', root), { recursive: true });
fs.writeFileSync(output, html);
console.log(`${output instanceof URL ? 'dist/copilot-export-reader.html' : output}: ${Math.round(html.length / 1024)} KB`);
