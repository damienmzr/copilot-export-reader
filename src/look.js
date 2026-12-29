// Colors of the drawings, computed from the four colors of config.json, and the blocks that surround a drawing.
import { t, num, percent } from './i18n.js';
import { CATEGORIES } from './reader.js';
import { h, config, choices } from './base.js';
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

// A drawing and the buttons that change what it shows. shapes: { id: [name, shape] }, or a function that returns them for each audience.
export function chart(shapes, name, { open, tall = false, size = tall ? 'tall' : '', audiences, filter, changed } = {}) {
  let who = audiences?.[0]?.[0], kept = '', shown = typeof shapes === 'function' ? shapes(who, kept) : shapes, id = Object.keys(shown)[0];
  const drawing = swarm({ open, alive: true, className: size }), draw = () => drawing.set(shown[id][1], `${name}, ${shown[id][0]}`), names = Object.entries(shown).map(([k, [label]]) => [k, label]); draw();
  // The filter counts what the view shows: a choice that the new view does not have goes back to all.
  const slot = filter && h('div', {}), filters = () => { const list = typeof filter.list === 'function' ? filter.list(who) : filter.list; if (!list.some(([k]) => k === kept)) { kept = ''; filter.change(kept); } slot.replaceChildren(choices(list, kept, x => { kept = x; shown = shapes(who, x); draw(); filter.change(x); }, filter.label)); }; if (filter) filters();
  return [slot, (names.length > 1 || audiences?.length > 1) && h('div', { class: 'above' }, audiences?.length > 1 && choices(audiences, who, x => { who = x; if (filter) filters(); shown = shapes(x, kept); draw(); changed?.(x); }, t('View')), names.length > 1 && choices(names, id, x => { id = x; draw(); }, t('Shape'))), drawing.host];
}
