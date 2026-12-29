// The charts, in HTML and SVG, without any library.
import { t, num, percent, longDate, shortDate } from './i18n.js';
import { addDays } from './reader.js';
import { h, tooltip, credits, people } from './base.js';

const NS = 'http://www.w3.org/2000/svg';
function svg(tag, attributes, ...children) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attributes)) if (v != null) e.setAttribute(k, v);
  e.append(...children.filter(x => x != null).map(x => typeof x === 'object' ? x : String(x)));
  return e;
}
export const legend = series => h('div', { class: 'legend' }, series.map(s => h('span', {}, h('i', { style: `background:${s.color}` }), s.name)));

// The ring of the header: a part of a whole.
export function ring(share, label, below) {
  const r = 52, turn = 2 * Math.PI * r, p = Math.max(0, Math.min(1, share)), circle = props => svg('circle', { cx: 60, cy: 60, r, fill: 'none', 'stroke-width': 11, ...props });
  return h('div', { class: 'ring' }, svg('svg', { viewBox: '0 0 120 120', 'aria-hidden': 'true' },
    circle({ stroke: 'currentColor', 'stroke-opacity': 0.18 }),
    circle({ stroke: 'var(--glow)', 'stroke-linecap': 'round', 'stroke-dasharray': `${turn * p} ${turn}`, transform: 'rotate(-90 60 60)' })),
  h('p', {}, h('b', {}, label), h('span', {}, below)));
}

// One bar cut into ordered slices, values below.
export function slices(parts) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  return h('div', { class: 'slices' },
    h('div', { class: 'band' }, parts.map((p, i) => p.value > 0 && h('i', { tabindex: 0, class: `s${i}`, style: `flex:${p.value} 0 0`, tip: `${p.name}\n${people(p.value)}, ${percent(p.value, total)}` }))),
    h('ul', {}, parts.map((p, i) => h('li', {}, h('p', {}, h('b', {}, num(p.value)), ' ', h('small', {}, percent(p.value, total))), h('p', {}, h('i', { class: `s${i}` }), p.name), p.note && h('small', {}, p.note)))));
}

// Horizontal bars. Several series are stacked. `max` sets the full length (the number of people, 100…).
export function bars(rows, series, { format = num, max, label } = {}) {
  const total = r => series.reduce((s, x) => s + (r[x.id] || 0), 0), full = max || Math.max(1e-9, ...rows.map(total));
  const detail = r => `${r.name}\n${series.length > 1 ? series.map(s => `${s.name}: ${format(r[s.id] || 0)}`).join('\n') : format(total(r))}`;
  return h('div', {}, series.length > 1 && legend(series),
    h('div', { class: 'bars' }, rows.map(r => [
      h('span', { class: 'name' }, r.name),
      h('span', { class: 'track', tabindex: 0, tip: detail(r) }, series.map(s => r[s.id] > 0 && h('i', { style: `width:${r[s.id] / full * 100}%;background:${r.color || s.color}` }))),
      h('span', { class: 'num' }, label ? label(r) : format(total(r)))])));
}

// ---------- time charts
const roundUp = v => { const p = 10 ** Math.floor(Math.log10(v || 1)); return [1, 2, 4, 6, 8, 10].map(k => k * p).find(k => k >= v) || v; };
const HEIGHT = 250, LEFT = 58, BOTTOM = 28;

function frame(max, description) {
  const width = innerWidth < 760 ? 340 : 560, y = v => HEIGHT - BOTTOM - v / max * (HEIGHT - BOTTOM - 12);
  const picture = svg('svg', { viewBox: `0 0 ${width} ${HEIGHT}`, role: 'img', 'aria-label': description });
  for (const part of [0, 0.25, 0.5, 0.75, 1]) picture.append(
    svg('line', { x1: LEFT, x2: width, y1: y(part * max), y2: y(part * max), stroke: 'var(--line)' }),
    svg('text', { x: LEFT - 10, y: y(part * max) + 4, 'text-anchor': 'end' }, num(part * max, max < 10 ? 1 : 0)));
  const hover = (x, w, content) => { const zone = svg('rect', { x, y: 0, width: w, height: HEIGHT - BOTTOM, fill: 'transparent' }); tooltip(zone, content); picture.append(zone); };
  const dateLabel = (x, d) => picture.append(svg('text', { x, y: HEIGHT - 6, 'text-anchor': 'middle' }, shortDate(d)));
  return { width, y, picture, hover, dateLabel, labels: width < 400 ? 4 : 6 };
}

// Stacked columns, one per day. `known`: [{ date, id1, id2 }], sorted. A day without data stays on the axis, empty.
export function columns(known, series) {
  const byDate = new Map(known.map(d => [d.date, d])), days = [];
  for (let d = known[0].date; d <= known.at(-1).date; d = addDays(d, 1)) days.push(byDate.get(d) || { date: d });
  const max = roundUp(Math.max(1, ...days.map(d => series.reduce((s, x) => s + (d[x.id] || 0), 0))));
  const { width, y, picture, hover, dateLabel, labels } = frame(max, t('Values per day, {start} to {end}', { start: longDate(days[0].date), end: longDate(days.at(-1).date) }));
  const step = (width - LEFT) / days.length, w = Math.min(24, Math.max(2, step - 3));
  days.forEach((d, i) => {
    let bottom = HEIGHT - BOTTOM;
    for (const s of series) {
      const height = HEIGHT - BOTTOM - y(d[s.id] || 0); if (height <= 0) continue;
      picture.append(svg('rect', { x: LEFT + i * step + (step - w) / 2, y: bottom - height, width: w, height: Math.max(1, height - 1), rx: Math.min(3, w / 3), fill: s.color })); bottom -= height;
    }
    hover(LEFT + i * step, step, `${longDate(d.date)}\n${series.map(s => `${s.name}: ${credits(d[s.id] || 0)}`).join('\n')}`);
    const every = Math.ceil(days.length / labels); if (i % every === 0 && i + every / 2 < days.length) dateLabel(LEFT + (i + 0.5) * step, d.date);
  });
  return h('div', { class: 'chart' }, series.length > 1 && legend(series), picture);
}

// Cumulative area facing a dashed limit. `points`: [{ date, total, allocated }]
export function cumulative(points, usedName, limitName) {
  const limited = points.some(p => p.allocated), max = roundUp(Math.max(1, ...points.map(p => Math.max(p.total, p.allocated || 0))));
  const { width, y, picture, hover, dateLabel, labels } = frame(max, `${usedName}: ${num(points.at(-1).total)}, ${longDate(points.at(-1).date)}`);
  const step = (width - LEFT - 40) / Math.max(1, points.length - 1), x = i => LEFT + 20 + i * step, line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.total)}`).join('');
  picture.append(svg('path', { d: `${line}L${x(points.length - 1)},${HEIGHT - BOTTOM}L${x(0)},${HEIGHT - BOTTOM}z`, fill: 'var(--usage)', 'fill-opacity': 0.13 }), svg('path', { d: line, fill: 'none', stroke: 'var(--usage)', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
  if (limited) picture.append(svg('path', { d: points.map((p, i) => i ? `H${x(i)}V${y(p.allocated || 0)}` : `M${x(0)},${y(p.allocated || 0)}`).join(''), fill: 'none', stroke: 'var(--credits)', 'stroke-width': 2, 'stroke-dasharray': '5 5' }));
  points.forEach((p, i) => {
    hover(x(i) - step / 2, step, `${longDate(p.date)}\n${usedName}: ${credits(p.total)}${p.allocated ? `\n${limitName}: ${num(p.allocated)}` : ''}`);
    const every = Math.ceil(points.length / labels); if (i % every === 0 && i + every / 2 < points.length) dateLabel(x(i), p.date);
  });
  return h('div', { class: 'chart' }, legend([{ name: usedName, color: 'var(--usage)' }, ...(limited ? [{ name: limitName, color: 'var(--credits)' }] : [])]), picture);
}
