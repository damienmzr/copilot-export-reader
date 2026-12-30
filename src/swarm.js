// The drawing. Every mark (dot, bubble, tile, bar) glides slowly from its old place to its new one, on a canvas.
// The table below each drawing holds the same data for the keyboard, screen readers and print.
import { num } from './i18n.js';
import { h, config, state, tooltip } from './base.js';

const DURATION = 1900, ease = p => 1 - (1 - p) ** 3.2, between = (a, b, p) => a + (b - a) * p, clamp = p => Math.max(0, Math.min(1, p));
const still = matchMedia('(prefers-reduced-motion: reduce)');
export const calm = () => still.matches || config.display === 'figures';
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
export const mix = (a, b, p) => '#' + rgb(a).map((v, i) => Math.round(between(v, rgb(b)[i], p)).toString(16).padStart(2, '0')).join('');
const light = c => { const [r, g, b] = c.map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
export const inkOn = hex => light(rgb(hex)) > .22 ? '#0b0f0d' : '#ffffff';

// ---------- numbers that count up. The page always holds the final value: only the entrance is animated.
const running = new Set();
export function countUp(value, format = num) {
  const e = h('span', {}, format(value));
  if (state.replay && !calm() && typeof value === 'number' && value > 0) {
    const start = performance.now(), whole = value >= 10, end = () => { e.textContent = format(value); running.delete(end); };
    const step = now => {
      if (!running.has(end)) return; const p = clamp((now - start) / 1700); if (p === 1 || (now - start > 200 && !e.isConnected)) return end();
      e.textContent = format(whole ? Math.round(value * ease(p)) : value * ease(p)); requestAnimationFrame(step);
    };
    running.add(end); requestAnimationFrame(step);
  }
  return e;
}

// ---------- icons
const pictures = new Map();
function picture(source, ready) {
  let p = pictures.get(source); if (!p) { p = new Image(); p.src = source; pictures.set(source, p); }
  if (!p.complete) p.addEventListener('load', ready, { once: true }); return p.complete && p.naturalWidth ? p : null;
}

// The same small image drawn hundreds of times: resized once, then copied.
const resized = new Map();
function sprite(source, size, ready) {
  const id = `${size} ${source}`; if (resized.has(id)) return resized.get(id);
  const image = picture(source, ready); if (!image) return null;
  const c = document.createElement('canvas'), pen = c.getContext('2d'); c.width = c.height = size; pen.imageSmoothingQuality = 'high'; pen.drawImage(image, 0, 0, size, size);
  if (resized.size > 400) resized.clear(); resized.set(id, c); return c;
}

// ---------- the drawing
export const FADED = .28;
const drawings = new Set(), FONT = 'Outfit, system-ui, sans-serif';
export function swarm({ ink = '#0b0f0d', paper = '#ffffff', alive = false, open, className = '' } = {}) {
  const canvas = h('canvas', { role: 'img' }), host = h('div', { class: `stage ${className}` }, canvas), pen = canvas.getContext('2d');
  let now = [], goal = [], notes = [], lines = [], shape, start = 0, W = 0, H = 0, over = -1, frameId = 0, size = '', title = '';
  const gone = o => ({ ...o, w: 0, h: 0, r: 0 });

  function place(animated) {
    W = host.clientWidth; H = host.clientHeight; if (!W || !H || !shape) return;
    const k = Math.min(2, devicePixelRatio || 1); canvas.width = W * k; canvas.height = H * k; pen.setTransform(k, 0, 0, k, 0, 0);
    const next = shape(W, H), before = now.filter(a => a.w > 0), n = next.marks.length; notes = next.notes; lines = next.lines || []; canvas.setAttribute('aria-label', [title, ...notes.filter(n => n.text).map(n => n.text)].join(', '));
    goal = next.marks.map((mark, i) => { const to = { ...mark, color: rgb(mark.color) }; return { to, from: before.length ? (i < before.length ? before[i] : gone(before[i % before.length])) : gone({ ...to, y: mark.y + 26 }), late: i / Math.max(1, n) }; });
    if (animated && n) before.slice(n).forEach((o, i) => { const v = next.marks[i % n]; goal.push({ from: o, to: { ...gone(o), x: v.x, y: v.y }, late: i / before.length, leaving: true }); });
    start = performance.now(); over = -1; if (animated && !calm()) request(); else { start -= 1e6; paint(performance.now()); }
  }
  const request = () => { cancelAnimationFrame(frameId); frameId = requestAnimationFrame(paint); };

  function paint(time) {
    const p = Math.max(0, (time - start) / DURATION), seen = [], drift = alive && !calm() && config.display !== 'classic'; pen.clearRect(0, 0, W, H);
    if (lines.length) { const at = b => p < 1 && now[b] || goal[b].to; pen.globalAlpha = clamp(p * 1.6 - .3) * .3; pen.strokeStyle = ink; pen.lineWidth = 2; for (const [a, b] of lines) if (goal[b] && !goal[b].leaving) { pen.beginPath(); pen.moveTo(goal[a].to.x, goal[a].to.y); pen.lineTo(at(b).x, at(b).y); pen.stroke(); } }
    goal.forEach(({ from, to, late }, i) => {
      const q = ease(clamp(p * 1.35 - late * .35)), o = { color: to.color.map((v, j) => between(from.color[j], v, q)) }; for (const k of ['x', 'y', 'w', 'h', 'r']) o[k] = between(from[k], to[k], q);
      seen.push({ ...o }); if (o.w < .4 || o.h < .4) return;
      if (drift && to.w > 24 && to.w === to.h) { o.x += Math.sin(time / 1900 + i * 1.7) * 1.6 * q; o.y += Math.cos(time / 2300 + i * 2.3) * 1.6 * q; }
      pen.globalAlpha = over >= 0 && over !== i && to.tip ? .38 : 1;
      const mark = to.figure === 'icon' && to.icon && sprite(to.icon, Math.ceil(to.w * 2), request);
      if (to.figure === 'person') person(o, to.hollow);
      else if (mark) { if (to.hollow) pen.globalAlpha *= FADED; pen.drawImage(mark, o.x - o.w / 2, o.y - o.h / 2, o.w, o.h); }
      else if (!to.bare || !to.icon) {
        pen.beginPath(); pen.roundRect(o.x - o.w / 2, o.y - o.h / 2, o.w, o.h, Math.max(0, Math.min(o.r, o.w / 2, o.h / 2)));
        if (to.hollow) { pen.save(); pen.clip(); pen.fillStyle = pen.strokeStyle = `rgb(${o.color})`; const seen = pen.globalAlpha; pen.globalAlpha = seen * .25; pen.fill(); pen.globalAlpha = seen; if (o.w >= 8) { pen.lineWidth = Math.max(2, o.w * .3); pen.stroke(); } pen.restore(); } else { pen.fillStyle = `rgb(${o.color})`; pen.fill(); }
        if (to.ring) { pen.lineWidth = 2.5; pen.strokeStyle = paper; pen.stroke(); }
      }
      if ((to.name || to.icon) && !to.figure && q > .7) label(to, o, (q - .7) / .3 * pen.globalAlpha);
    });
    now = seen; const f = clamp(p * 1.6 - .5);
    for (const n of notes) if (n.icon) { const image = sprite(n.icon, n.size * 2, request); pen.globalAlpha = f; if (image) pen.drawImage(image, n.x, n.y, n.size, n.size); } else { pen.globalAlpha = f * n.opacity; pen.fillStyle = ink; pen.font = `${n.weight} ${n.size}px ${FONT}`; pen.textAlign = n.align; pen.fillText(n.text, n.x, n.y); }
    pen.globalAlpha = 1; if (canvas.isConnected && (p < 1.05 || drift)) request();
  }

  // A head and shoulders, in the box of the mark.
  function person(o, hollow) {
    const { x, y, w, h } = o; if (w < 1) return; const thin = hollow ? Math.min(w * .2, Math.max(1, w * .1)) : 0, top = y + h * .06; pen.beginPath();
    pen.arc(x, y - h * .25, w * .24 - thin / 2, 0, 7); pen.closePath(); pen.moveTo(x - w * .44 + thin / 2, y + h * .5 - thin / 2);
    pen.bezierCurveTo(x - w * .44 + thin / 2, top + h * .1, x - w * .26, top, x, top); pen.bezierCurveTo(x + w * .26, top, x + w * .44 - thin / 2, top + h * .1, x + w * .44 - thin / 2, y + h * .5 - thin / 2); pen.closePath();
    if (hollow) { pen.lineWidth = thin; pen.strokeStyle = `rgb(${o.color})`; pen.stroke(); } else { pen.fillStyle = `rgb(${o.color})`; pen.fill(); }
  }

  // An image, on a white square when the color behind it is strong.
  function stamp(to, image, x, y, s) {
    if (to.badge) { pen.fillStyle = '#ffffff'; pen.beginPath(); pen.roundRect(x, y, s, s, s * .26); pen.fill(); const m = s * .13; x += m; y += m; s -= 2 * m; }
    pen.drawImage(image, x, y, s, s);
  }

  // The icon, the value and the name, as long as they fit.
  function label(to, o, alpha) {
    const round = to.r >= Math.min(to.w, to.h) / 2 - 1, room = round ? to.w * .8 : to.w - 24, image = to.icon && picture(to.icon, request); pen.globalAlpha = alpha;
    if (to.bare) { if (image) pen.drawImage(image, o.x - o.w / 2, o.y - o.h / 2, o.w, o.h); return; }
    if (to.icon && image && round && (to.w < 74 || (!to.name && to.value == null))) { const s = Math.min(to.w, to.h) * .6; if (s > 9) stamp(to, image, o.x - s / 2, o.y - s / 2, s); return; }
    const big = to.value == null ? 0 : Math.max(15, round ? Math.min(to.w * .24, 64) : Math.min(46, to.w * .22, to.h * .3)); pen.fillStyle = inkOn('#' + to.color.map(v => v.toString(16).padStart(2, '0')).join(''));
    pen.font = `800 ${big}px ${FONT}`; const wide = big ? pen.measureText(to.value).width : 0; if (big && (wide > room || to.h < big + 14)) return;
    const s = big ? Math.max(13, Math.min(20, big * .42)) : Math.max(13, Math.min(24, to.w * .115)), lines = []; let line = ''; pen.font = `${big ? 500 : 700} ${s}px ${FONT}`;
    for (const word of (to.name || '').split(' ')) { const longer = line ? `${line} ${word}` : word; if (pen.measureText(longer).width > room && line) { lines.push(line); line = word; } else line = longer; } if (line) lines.push(line);
    const corner = image && !round ? Math.min(44, to.w * .2, to.h * .3) : 0; if (corner > 15 && wide + corner + 34 < to.w) stamp(to, image, o.x + to.w / 2 - corner - 12, o.y - to.h / 2 + 12, corner);
    pen.fillStyle = inkOn('#' + to.color.map(v => v.toString(16).padStart(2, '0')).join(''));
    const mark = image && round ? Math.min(to.w * .26, 64) : 0, free = round ? to.h * .8 : to.h, fits = lines.every(l => pen.measureText(l).width <= room) && big + mark + lines.length * s * 1.15 + 16 < free, kept = fits ? lines : [];
    if (!big && !kept.length && !mark) return;
    const high = mark * 1.15 + big * .8 + kept.length * s * 1.15, y = round ? o.y - high / 2 : o.y - to.h / 2 + 16, x = round ? o.x : o.x - to.w / 2 + 14; pen.textAlign = round ? 'center' : 'left';
    if (mark) { const ink = pen.fillStyle; stamp(to, image, x - mark / 2, y, mark); pen.fillStyle = ink; }
    if (big) { pen.font = `800 ${big}px ${FONT}`; pen.fillText(to.value, x, y + mark * 1.15 + big * .76); }
    pen.font = `${big ? 500 : 700} ${s}px ${FONT}`; kept.forEach((l, i) => pen.fillText(l, x, y + mark * 1.15 + big * .8 + (i + .95) * s * 1.15));
  }

  const under = e => { const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let i = goal.length; while (i--) { const a = goal[i].to; if (a.tip && !goal[i].leaving && Math.abs(x - a.x) < Math.max(9, a.w / 2) && Math.abs(y - a.y) < Math.max(9, a.h / 2)) return i; } return -1; };
  const [show, hide] = tooltip(canvas, () => over < 0 ? null : goal[over].to.tip, { manual: true });
  canvas.addEventListener('pointermove', e => { const i = under(e); if (i !== over) { over = i; request(); } canvas.style.cursor = open && i >= 0 && goal[i].to.item ? 'pointer' : ''; if (i < 0) hide(); else show(e); });
  canvas.addEventListener('pointerleave', () => { over = -1; hide(); request(); });
  if (open) canvas.addEventListener('click', e => { const i = under(e); if (i >= 0 && goal[i].to.item) { e.stopPropagation(); hide(); open(goal[i].to.item); } });
  new ResizeObserver(() => { const k = `${host.clientWidth}x${host.clientHeight}`; if (k === size) return; const first = !size; size = k; place(first && state.replay); }).observe(host);

  const me = { host, finish: () => { start = -1e6; paint(performance.now()); }, refresh: request,
    set(next, name, animated = true) { shape = next; title = name || ''; if (size) place(animated); return me; } };
  for (const d of drawings) if (!d.host.isConnected && d.used) drawings.delete(d);
  drawings.add(me); requestAnimationFrame(() => { me.used = true; });
  return me;
}
document.fonts?.ready.then(() => drawings.forEach(d => d.refresh()));
addEventListener('beforeprint', () => { running.forEach(end => end()); drawings.forEach(d => d.host.isConnected && d.finish()); });
