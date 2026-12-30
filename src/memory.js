// What the page remembers, only when "Keep my files on this computer" is ticked: the exports as they were dropped, the periods
// entered by hand and the settings that were changed. Everything stays in this browser. Names come back hidden, and the fictional data is never kept.
import { config, state, schemas, enterPeriod } from './base.js';
import { readExport } from './reader.js';

const LEFT_OUT = ['icons', 'agentIcons', 'hideNames', 'keep'], opened = JSON.parse(JSON.stringify(config));
// Pages of two organizations do not mix their files on the same computer.
const space = opened.organization || 'default', wait = r => new Promise((yes, no) => { r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); });
let store = null, ready = false, lastFiles = '';
export const memory = { working: false, on: false };

const open = () => { const r = indexedDB.open('copilot-export-reader', 1); r.onupgradeneeded = () => r.result.createObjectStore('kept'); return wait(r); };
const act = (mode, action) => store ? wait(action(store.transaction('kept', mode).objectStore('kept'))) : Promise.reject(new Error('closed'));
const write = (what, value) => act('readwrite', s => s.put(value, `${space}/${what}`)), read = what => act('readonly', s => s.get(`${space}/${what}`));

// Only what differs from the page as it was opened: a newer page keeps its own logo and colors.
const changed = () => Object.fromEntries(Object.entries({ ...config, licenses: state.sample ? config.licenses : state.licenses, purchasedLicenses: state.sample ? config.purchasedLicenses : state.purchased }).filter(([k, v]) => !LEFT_OUT.includes(k) && JSON.stringify(v) !== JSON.stringify(opened[k])));
const byHand = f => f.period.byHand ? { start: f.period.start, end: f.period.end } : null;

// Returns the settings that were kept. The files go straight to the state.
export async function recall() {
  try { store = await open(); memory.working = true; } catch { return null; }
  const about = await read('settings').catch(() => null); memory.on = about ? about.on : !!config.keep; ready = true;
  if (!memory.on) return null;
  for (const { name, content, day, period } of await read('files').catch(() => null) || []) {
    const f = Object.assign(readExport(schemas, name, content, day), { origin: { content, day } }); if (period) enterPeriod(f, period); state.files.push(f);
  }
  lastFiles = signature(); return about?.settings || null;
}

const signature = () => state.files.map(f => [f.name, f.origin?.day, f.origin?.content.length, JSON.stringify(byHand(f))].join('|')).join('\n');
// Called after each change. The files are only lastFiles again when one of them changed.
export async function remember() {
  if (!ready || !memory.on) return;
  try {
    await write('settings', { on: true, settings: changed() });
    if (state.sample || signature() === lastFiles) return;
    const now = signature(); await write('files', state.files.filter(f => f.origin).map(f => ({ name: f.name, ...f.origin, period: byHand(f) }))); lastFiles = now; memory.failed = false;
  } catch { memory.failed = true; }
}
export async function keepFiles(on) {
  memory.on = on; lastFiles = '';
  if (on) return remember();
  try { await write('files', []); await write('settings', { on: false }); memory.failed = false; } catch { memory.failed = true; }
}
