// Settings saved by an earlier version: a config.json, or a page saved from Customize. Only the settings are read, never the code.
const MOVED = { licenses: 'adoption', indicators: 'overview' };           // tabs of version 1.0 that moved
const OLD_COLORS = { credits: '#b86e14' };   // defaults of version 1.0: nobody chose them
const HEX_COLOR = /^#[0-9a-f]{6}$/i, EMBEDDED = /^data:image\/(png|jpeg|webp|svg\+xml)[;,]/;
// How much is drawn: shapes that move, plain bars, or numbers in tables.
export const DISPLAYS = ['visual', 'classic', 'figures'];
export const currentTabs = list => [...new Set(list.map(id => MOVED[id] || id))];

export function readSettings(content) {
  const inside = content.match(/<script type="application\/json" id="config">([\s\S]*?)<\/script>/);
  try { const o = JSON.parse(inside ? inside[1] : content.replace(/^\uFEFF/, '')); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch { return null; }
}

// What is unknown or of the wrong type is left out: the current value stays.
export function mergeSettings(current, saved, tabs, tiles) {
  const next = { ...current }, whole = (v, min) => Number.isInteger(v) && v >= min;
  for (const name of ['language', 'title', 'organization', 'note']) if (typeof saved[name] === 'string') next[name] = saved[name].slice(0, 160);
  if (saved.logo === '' || EMBEDDED.test(saved.logo || '')) next.logo = saved.logo;
  if (typeof saved.hideNames === 'boolean') next.hideNames = saved.hideNames;
  if (DISPLAYS.includes(saved.display)) next.display = saved.display;
  if (saved.licenses === null || whole(saved.licenses, 1)) next.licenses = saved.licenses;
  for (const [name, min] of [['regularDays', 2], ['frequentDays', 3], ['sharedAgentUsers', 2], ['alertShare', 1]]) if (whole(saved[name], min)) next[name] = saved[name];
  next.colors = { ...current.colors, ...Object.fromEntries(Object.entries(saved.colors || {}).filter(([k, v]) => k in current.colors && HEX_COLOR.test(v) && v !== OLD_COLORS[k])) };
  for (const name of ['icons', 'agentIcons']) next[name] = { ...current[name], ...Object.fromEntries(Object.entries(saved[name] || {}).filter(([, v]) => EMBEDDED.test(v))) };
  for (const [name, known, clean] of [['tabs', tabs, currentTabs], ['tiles', tiles, x => x]]) if (Array.isArray(saved[name])) { const kept = clean(saved[name]).filter(id => known.includes(id)); if (kept.length) next[name] = kept; }
  return next;
}
