// Colors of the drawings, computed from the four colors of config.json, and the blocks that surround a drawing.
import { t, num, percent, longDate } from './i18n.js';
import { CATEGORIES } from './reader.js';
import { h, config, choices, table } from './base.js';
import { mix, countUp, swarm } from './swarm.js';
import { bubbles, tiles, strips } from './shapes.js';

const GRAY = '#6d7773';
// `dark` lightens the colors for a black background. With its default colors, the page uses tones checked for color blindness.
export function palette(dark = false) {
  const { usage, agents, credits } = config.colors, lift = c => ({ '#0b7a5c': '#2faf88', '#5a68d8': '#7480e6', '#ff7452': '#f76a5a' })[c.toLowerCase()] || mix(c, '#ffffff', .3);
  return dark
    ? { usage: lift(usage), agents: lift(agents), credits: lift(credits), other: '#7d8884', profiles: ['#8d9994', mix(lift(usage), '#0b0f0d', .42), lift(usage), mix(lift(usage), '#ffffff', .66)], line: '#3a4441', limit: '#ffffff', ink: '#ffffff', paper: '#0b0f0d' }
    : { usage, agents, credits, other: GRAY, profiles: ['#8d9994', mix(usage, '#ffffff', .66), mix(usage, '#ffffff', .24), mix(usage, '#0b0f0d', .36)], line: '#d5dcd9', limit: '#0b0f0d', ink: '#0b0f0d', paper: '#ffffff' };
}
export const categoryColor = (category, tones = palette()) => ({ [CATEGORIES[0]]: tones.agents, [CATEGORIES[1]]: tones.credits, [CATEGORIES[2]]: tones.other })[category] || tones.agents;

// A big number, and small ones next to it. small: [[value, label, { format, color }]]
export const share = v => percent(v, 100);
export const figure = (value, { format = num, after, size = '' } = {}) => h('p', { class: `figure ${size}` }, value == null ? '·' : countUp(value, format), after && h('small', {}, after));
export const small = list => h('div', { class: 'small-figures' }, list.filter(x => x && x[0] != null).map(([value, label, { format = num, color, icon } = {}]) => h('div', {}, h('p', { class: 'figure' }, typeof value === 'number' ? countUp(value, format) : value), h('p', {}, icon && h('img', { src: icon, alt: '', width: 20, height: 20 }), color && h('i', { class: 'dot', style: `background:${color}` }), label))));
export const headline = (value, options, list, ...more) => h('div', { class: 'headline' }, figure(value, { size: 'huge', ...options }), small(list), more);

// The same data as bubbles, tiles or bars.
export const threeShapes = data => ({ bubbles: [t('Bubbles'), bubbles(data)], tiles: [t('Tiles'), tiles(data)], bars: [t('Bars'), strips(data)] });

// ---------- the display level, chosen in Customize: visual (as drawn), classic (bars), figures (numbers only)
export const visual = () => !['classic', 'figures'].includes(config.display);
export const figuresOnly = () => config.display === 'figures';
// Days stay in columns: they already are a plain chart. `plain`: on a colored background, the full color of an app or a tool would not be readable.
export const plainShape = (shape, plain) => visual() || figuresOnly() || !shape.list ? shape : strips(plain ? shape.list.map(d => ({ ...d, strong: null })) : shape.list, 12, shape.whole, plain);

// The numbers of a shape, in a few lines. The style sheet hides the lines that do not fit.
const linesOf = shape => shape.days ? [...shape.days].reverse().map(d => [longDate(d.date), shape.format(d.value)]) : (shape.whole ? shape.list : [...shape.list].sort((a, b) => b.value - a.value)).filter(d => d.value > 0 || shape.names).slice(0, 24).map(d => [d.name, d.value > 0 ? num(d.value) : '', d.icon]);
export function numberLines(shape) {
  const list = linesOf(shape);
  return h('ul', { class: 'lines', style: `--n:${Math.min(6, list.length)}` }, (list.length > 1 || shape.names) && list.map(([name, value, icon]) => h('li', {}, icon && h('img', { src: icon, alt: '', width: 20, height: 20 }), h('span', {}, name), h('b', {}, value))));
}
// The same thing in a card: every number, sortable.
function numberTable(shape, id, open) {
  if (shape.days) return table(id, shape.days, [{ title: t('Date'), main: 1, get: d => d.date, show: longDate }, { title: t('Value'), num: 1, get: d => d.value, show: v => shape.format(v) }, shape.days.at(-1).limit && { title: shape.limitName, num: 1, get: d => d.limit }, shape.days.at(-1).limit && { title: '%', num: 1, get: d => d.limit ? d.value / d.limit : null, show: x => percent(x, 1) }].filter(Boolean), { limit: 10 });
  const all = shape.list.reduce((s, d) => s + d.value, 0), icon = d => d.icon && !d.figure ? h('span', { class: 'app' }, h('img', { src: d.icon, alt: '', width: 22, height: 22 }), d.name) : d.name;
  return table(id, shape.list, [{ title: t('Name'), main: shape.whole, up: 1, get: d => shape.whole ? shape.list.indexOf(d) : d.name, show: (_, d) => icon(d) }, { title: t('Number'), num: 1, main: !shape.whole, get: d => d.value, show: v => num(v) }, shape.whole && { title: '%', num: 1, get: d => d.value / (all || 1), show: x => percent(x, 1) }].filter(Boolean), { limit: 10, can: d => d.item, open: open && (d => open(d.item)) });
}
// Two bars do not need the height of a hundred bubbles.
const fitBars = (host, shape) => { host.style.cssText = !visual() && shape?.list ? (n => `height:${n}px;min-height:${n}px`)(48 * Math.max(2, Math.min(12, shape.list.filter(d => d.value > 0).length))) : ''; };
// What the overview, the priorities and the presentation use: a drawing, or its numbers in a few lines.
export function drawingOf(shape, name, options = {}) {
  if (figuresOnly()) return numberLines(shape);
  const { host } = swarm({ alive: true, ...options }).set(plainShape(shape, options.plain), name); if (!options.fill) fitBars(host, shape.whole && shape); return host;
}

// A drawing and the buttons that change what it shows. shapes: { id: [name, shape] }, or a function that returns them for each audience.
// `tabled`: the card already has a table of the same numbers, so the figures level adds none.
export function chart(shapes, name, { open, tall = false, size = tall ? 'tall' : '', audiences, filter, changed, tabled } = {}) {
  if (tabled && figuresOnly()) return null;
  let who = audiences?.[0]?.[0], kept = '', shown = typeof shapes === 'function' ? shapes(who, kept) : shapes; const names = figuresOnly() ? [] : Object.entries(shown).map(([k, [label]]) => [k, label]);
  let id = !visual() && shown.bars ? 'bars' : Object.keys(shown)[0];
  const drawing = figuresOnly() ? { host: h('div', {}), set(shape) { this.host.replaceChildren(numberTable(shape, `chart-${name}`, open)); } } : swarm({ open, alive: true, className: size });
  const draw = () => { const shape = shown[id][1]; drawing.set(names.length > 1 ? shape : plainShape(shape), `${name}, ${shown[id][0]}`); if (!figuresOnly()) fitBars(drawing.host, (id === 'bars' || names.length === 1) && shape); }; draw();
  // The filter counts what the view shows: a choice that the new view does not have goes back to all.
  const slot = filter && h('div', {}), filters = () => { const list = typeof filter.list === 'function' ? filter.list(who) : filter.list; if (!list.some(([k]) => k === kept)) { kept = ''; filter.change(kept); } slot.replaceChildren(choices(list, kept, x => { kept = x; shown = shapes(who, x); draw(); filter.change(x); }, filter.label)); }; if (filter) filters();
  return [slot, (names.length > 1 || audiences?.length > 1) && h('div', { class: 'above' }, audiences?.length > 1 && choices(audiences, who, x => { who = x; if (filter) filters(); shown = shapes(x, kept); draw(); changed?.(x); }, t('View')), names.length > 1 && choices(names, id, x => { id = x; draw(); }, t('Shape'))), drawing.host];
}
