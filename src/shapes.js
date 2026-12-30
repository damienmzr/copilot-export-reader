// Where each mark goes. A shape takes the data, then the size of the drawing, and returns { marks, notes }.
// The drawing itself, and the slow glide from one shape to the next, are in swarm.js.
// Each shape also carries its data (list or days), so that look.js can show the same numbers as bars or in a table.
import { t, tx, num, longDate, shortDate } from './i18n.js';

const carry = (data, shape) => Object.assign(shape, data);
const add = (list, f) => list.reduce((s, x) => s + f(x), 0);
const note = (x, y, text, size, weight, align = 'left', opacity = 1) => ({ x, y, text: String(text), size, weight, align, opacity });
const tipOf = d => [d.name, d.detail || num(d.value)];

// Packed circles, from the largest to the smallest. The first one stays in the middle.
const packs = new Map();
function pack(sizes, W, H) {
  const ratio = Math.max(.4, Math.min(3.4, Math.round(W / H * 4) / 4)), id = `${sizes.join()}|${ratio}`; let placed = packs.get(id);
  if (!placed) {
    const gap = .022, top = sizes[0] || 1; placed = [];
    for (const size of sizes) {
      const r = Math.max(.05, size / top);
      if (!placed.length) { placed.push({ x: 0, y: 0, r }); continue; }
      if (placed.length === 1) { placed.push(ratio >= 1 ? { x: placed[0].r + r + gap, y: 0, r } : { x: 0, y: placed[0].r + r + gap, r }); continue; }
      const weight = add(placed, p => p.r * p.r), cx = add(placed, p => p.x * p.r * p.r) / weight, cy = add(placed, p => p.y * p.r * p.r) / weight; let best = { x: 0, y: 0, r }, cost = Infinity;
      for (let i = 0; i < placed.length; i++) for (let j = i + 1; j < placed.length; j++) {
        const a = placed[i], b = placed[j], ra = a.r + r + gap, rb = b.r + r + gap, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d > ra + rb) continue;
        const k = (ra * ra - rb * rb + d * d) / (2 * d), h2 = ra * ra - k * k; if (h2 < 0) continue; const h = Math.sqrt(h2);
        for (const side of [1, -1]) {
          const x = a.x + k * dx / d + side * h * dy / d, y = a.y + k * dy / d - side * h * dx / d, q = ((x - cx) / ratio) ** 2 + (y - cy) ** 2;
          if (q < cost && placed.every(o => Math.hypot(o.x - x, o.y - y) >= o.r + r + gap - 1e-6)) { cost = q; best = { x, y, r }; }
        }
      }
      placed.push(best);
    }
    if (packs.size > 60) packs.clear(); packs.set(id, placed);
  }
  const x0 = Math.min(...placed.map(p => p.x - p.r)), x1 = Math.max(...placed.map(p => p.x + p.r)), y0 = Math.min(...placed.map(p => p.y - p.r)), y1 = Math.max(...placed.map(p => p.y + p.r));
  const k = Math.min(W / (x1 - x0), H / (y1 - y0), Math.min(W, H) * .36) * .985;
  return placed.map(p => ({ x: W / 2 + (p.x - (x0 + x1) / 2) * k, y: H / 2 + (p.y - (y0 + y1) / 2) * k, r: p.r * k }));
}

// Rectangles whose area follows the values.
function squarify(values, x, y, w, h, out = []) {
  if (!values.length) return out;
  const scale = w * h / add(values, v => v), side = Math.min(w, h); let n = 1;
  const worst = k => { const row = values.slice(0, k), s = add(row, v => v) * scale; return Math.max(...row.map(v => Math.max(side * side * v * scale / (s * s), s * s / (side * side * v * scale)))); };
  while (n < values.length && worst(n + 1) <= worst(n)) n++;
  const row = values.slice(0, n), depth = add(row, v => v) * scale / side; let from = 0;
  for (const v of row) { const length = v * scale / depth; out.push(w >= h ? { x, y: y + from, w: depth, h: length } : { x: x + from, y, w: length, h: depth }); from += length; }
  return w >= h ? squarify(values.slice(n), x + depth, y, w - depth, h, out) : squarify(values.slice(n), x, y + depth, w, h - depth, out);
}

// data: [{ name, value, color, detail, icon, item }]. Beyond the limit, the smallest ones are only in the table.
const largest = (data, limit, ordered) => { const list = data.filter(d => d.value > 0); return (ordered ? list : list.sort((a, b) => b.value - a.value)).slice(0, limit); };
const marked = d => ({ color: d.color, name: d.name, value: num(d.value), icon: d.icon, badge: d.badge, figure: d.figure, item: d.item, tip: tipOf(d) });

export const bubbles = (data, limit = 90) => carry({ list: data }, (W, H) => { const list = largest(data, limit); return { marks: pack(list.map(d => Math.sqrt(d.value)), W, H).map((p, i) => ({ ...marked(list[i]), x: p.x, y: p.y, w: 2 * p.r, h: 2 * p.r, r: p.r })), notes: [] }; });

export const tiles = (data, limit = 60) => carry({ list: data }, (W, H) => { const list = largest(data, limit); return { marks: squarify(list.map(d => d.value), 0, 0, W, H).map((p, i) => ({ ...marked(list[i]), x: p.x + p.w / 2, y: p.y + p.h / 2, w: Math.max(2, p.w - 5), h: Math.max(2, p.h - 5), r: 12 })), notes: [] }; });

// `ordered` keeps the order of the data: no usage, occasional, regular, frequent. `middle` centers a few bars in a high drawing.
export const strips = (data, limit = 12, ordered = false, middle = false) => carry({ list: data }, (W, H) => {
  const list = largest(data, Math.min(limit, Math.max(3, Math.floor(H / 34))), ordered), marks = [], notes = []; if (!list.length) return { marks, notes };
  const h = Math.min(56, H / list.length), above = middle ? (H - h * list.length) / 2 : 0, top = Math.max(...list.map(d => d.value)), narrow = W < 560, icon = list.some(d => d.icon) ? 34 : 0, from = narrow ? icon : Math.min(250, W * .3) + icon;
  list.forEach((d, i) => {
    const y = above + i * h + h / 2, length = Math.max(4, (W - from - 80) * d.value / top), thick = narrow ? h * .34 : h * .62, at = narrow ? y + h * .2 : y;
    marks.push({ ...marked(d), color: d.strong || d.color, name: null, icon: null, figure: null, x: from + length / 2, y: at, w: length, h: thick, r: Math.min(8, thick / 2) });
    if (d.icon) marks.push({ x: 13, y, w: 26, h: 26, r: 6, color: d.color, icon: d.plainIcon || d.icon, bare: true });
    notes.push(note(icon, narrow ? y - h * .1 : y + 5, d.name, narrow ? 13 : 15, 500), note(from + length + 10, at + 6, num(d.value), 16, 800));
  });
  return { marks, notes };
});

// One person, one silhouette. groups: [{ name, color, hollow, count, items }]. Past 1,500 people, one dot stands for several.
export const dots = (groups, { bare = false, look = 'person', unit = tx('1 figure = {n} people') } = {}) => carry({ list: groups.map(g => ({ name: g.name, value: g.count, color: g.color, icon: g.icon })), whole: true }, (W, H) => {
  const everyone = add(groups, g => g.count), per = [1, 2, 5, 10, 25, 50, 100, 250, 500].find(k => everyone / k <= 1500) || 1000, marks = [], notes = [], shown = groups.filter(g => g.count).map(g => ({ ...g, n: Math.ceil(g.count / per) }));
  if (!shown.length) return { marks, notes };
  const narrow = shown.length > 2 && W < (H < 260 ? 430 : 520), split = g => W < 520 && g.name.length > 16 ? g.name.split(/(?<=,) /) : [g.name], foot = bare ? 0 : 41 + 17 * Math.max(...shown.map(g => split(g).length)), gap = 26, least = g => bare ? 0 : Math.max(92, W < 520 ? 0 : g.name.length * 7.6 + (g.icon ? 24 : 0)), rows = Math.ceil(shown.length / 2), low = per > 1 ? 24 : 0, room = H - low;
  const zones = shown.map((g, i) => ({ x: (i % 2) * W / 2, y: Math.floor(i / 2) * room / rows, w: W / 2 - 14, h: room / rows - foot }));
  let s = look === 'icon' ? 46 : 60; const across = k => { const lines = Math.max(1, Math.floor((room - foot) / k)); return add(shown, g => Math.max(least(g), Math.ceil(g.n / lines) * k)) + gap * (shown.length - 1); };
  if (narrow) while (s > 2.5 && shown.some((g, i) => Math.floor(zones[i].w / s) * Math.floor(zones[i].h / s) < g.n)) s -= .25;
  else while (s > 2.5 && across(s) > W) s -= .25;
  const lines = Math.max(1, Math.floor((room - foot) / s)); let left = narrow ? 0 : Math.max(0, (W - across(s)) / 2);
  shown.forEach((g, i) => {
    const zone = narrow ? zones[i] : { x: left, y: 0, h: room - foot }, high = narrow ? Math.max(1, Math.floor(zone.h / s)) : lines, d = s * .86, floor = zone.y + zone.h;
    for (let k = 0; k < g.n; k++) { const who = per === 1 ? g.items?.[k] : null; marks.push({ x: zone.x + (Math.floor(k / high) + .5) * s, y: floor - (k % high + .5) * s, w: d, h: d, r: d / 2, color: g.color, hollow: g.items?.[k * per]?.hollow ?? g.hollow, figure: look, icon: look === 'icon' ? g.items?.[k * per]?.icon || g.icon : null, item: who?.item, tip: who ? [who.name, who.detail] : [g.name, num(g.count)] }); }
    if (!bare) notes.push(note(zone.x, floor + 32, num(g.count), 28, 800), ...(g.icon ? [{ icon: g.icon, x: zone.x, y: floor + 38, size: 17 }] : []), ...split(g).map((line, k) => note(zone.x + (g.icon ? 24 : 0), floor + 51 + 17 * k, line, 14, 500, 'left', .8)));
    left += Math.max(least(g), Math.ceil(g.n / lines) * s) + gap;
  });
  if (per > 1) notes.push(note(0, H - 4, t(unit, { n: per }), 14, 500, 'left', .7));
  return { marks, notes };
});

// One column per day, with an optional limit. days: [{ date, value, limit }]
export const calendar = (days, { color, line, limitName, format = num, bare = false }) => carry({ days, format, limitName }, (W, H) => {
  if (!days.length) return { marks: [], notes: [] };
  const limit = days.at(-1).limit || 0, head = bare ? 4 : 30, foot = bare ? 2 : 24, top = Math.max(limit, ...days.map(d => d.value), 1) * 1.02, y = v => H - foot - v / top * (H - foot - head), step = W / days.length;
  const marks = days.map((d, i) => ({ x: (i + .5) * step, y: (y(0) + y(d.value)) / 2, w: step * .74, h: Math.max(1, y(0) - y(d.value)), r: Math.min(5, step * .3), color, tip: [longDate(d.date), format(d.value)] }));
  const notes = [note(0, H - 5, shortDate(days[0].date), 14, 500, 'left', .8), note(W, H - 5, shortDate(days.at(-1).date), 14, 500, 'right', .8)];
  if (limit) { marks.push({ x: W / 2, y: y(limit), w: W, h: 3, r: 1.5, color: line, tip: [limitName, num(limit)] }); notes.push(note(0, y(limit) - 10, `${num(limit)} ${limitName}`, 15, 700)); }
  return { marks, notes: bare ? [] : notes };
});

// What is linked to one agent, one person or one app: the subject in the middle, its links around it.
export const orbit = (center, links, limit = 100) => (W, H) => {
  const list = [...links].sort((a, b) => b.value - a.value).slice(0, limit), top = Math.max(1, ...list.map(d => d.value)), n = list.length;
  const middle = (x, y, r) => ({ ...marked(center), value: center.big ?? null, item: null, x, y, w: 2 * r, h: 2 * r, r }), around = (d, x, y, r) => ({ ...marked(d), value: null, tip: tipOf(d), x, y, w: 2 * r, h: 2 * r, r });
  if (n > 14) { const small = n > 40 ? .1 : .16, wide = n > 40 ? .24 : .4; return { marks: pack([1, ...list.map(d => small + (wide - small) * Math.sqrt(d.value / top))], W, H).map((p, i) => i ? around(list[i - 1], p.x, p.y, p.r) : middle(p.x, p.y, p.r)), notes: [] }; }
  // The name of an agent goes on the outer side of its mark, away from the center.
  const rim = list.some(d => d.caption) ? 22 : 0, r = Math.min(H * (rim ? .112 : .135), Math.PI * (H / 2 - 40) / Math.max(5, n) * .8), R = Math.min(Math.min(W, H) * .19, H / 2 - 2 * r - rim - 16), wideness = Math.min(W / 2 - r - 4, (H / 2 - r - 4) * 1.6);
  const marks = [middle(W / 2, H / 2, R), ...list.map((d, i) => { const angle = -Math.PI / 2 + (i + .5) / n * 2 * Math.PI; return ({ ...around(d, W / 2 + Math.cos(angle) * wideness, H / 2 + Math.sin(angle) * (H / 2 - r - 4 - rim), r * (.7 + .3 * d.value / top)), ...(d.caption && { name: null }) }); })];
  const caption = (m, name) => { const text = name.length > 24 ? name.slice(0, 23) + '…' : name, half = Math.min(W / 2, text.length * 3.8); return note(Math.max(half, Math.min(W - half, m.x)), m.y < H / 2 - 1 ? m.y - m.r - 7 : m.y + m.r + 16, text, 13, 600, 'center'); };
  const notes = list.flatMap((d, i) => d.caption ? [caption(marks[i + 1], d.name)] : []);
  return { marks, notes, lines: list.map((_, i) => [0, i + 1]) };
};
