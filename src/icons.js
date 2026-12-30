// The mark of each app. Microsoft restricts the use of its product icons, so this repository has none:
// each app gets a letter on its color. To show your own images, name them in config.json, for example "icons": { "Teams": "teams.svg" }.
import { t } from './i18n.js';
import { h, config } from './base.js';
import { ORIGINS, HARNESSES, normalize } from './reader.js';
import { inkOn } from './swarm.js';
import { ITEM_TYPES } from './platform.js';

const APPS = {
  Teams: ['T', '#5b5fc7'], Word: ['W', '#2b66b8'], Excel: ['X', '#1d7044'], PowerPoint: ['P', '#d63f4c'], Outlook: ['O', '#1a73b8'], OneNote: ['N', '#7a3fa0'], Loop: ['L', '#7048c4'], Edge: ['E', '#0d7f94'],
  'Copilot app': ['C', '#0b0f0d'], 'Chat, work': ['work', '#12805f'], 'Chat, web': ['web', '#3a6ea5'], 'copilot.cloud': ['cloud', '#5c6764']
};
const CLOUD = '<path d="M32 68a14 14 0 0 1-1-28 19 19 0 0 1 36-3 15.5 15.5 0 0 1 0 31z" fill="INK"/>';
// The two chats are Copilot with a badge: a briefcase for work, a globe for the web.
const BADGES = {
  work: '<rect x="54" y="62" width="30" height="21" rx="4" fill="#fff"/><path d="M63 62v-4a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v4" fill="none" stroke="#fff" stroke-width="4"/>',
  web: '<g fill="none" stroke="#fff" stroke-width="4"><circle cx="69" cy="69" r="15"/><ellipse cx="69" cy="69" rx="6" ry="15"/><path d="M54 69h30"/></g>'
};
const PICTURE = /^data:image\/(png|jpeg|webp|svg\+xml)[;,]/;
const own = name => PICTURE.test(config.icons?.[name] || '') ? config.icons[name] : null;
const letterOf = name => APPS[name]?.[0] || name[0].toUpperCase();
export const appColor = name => APPS[name]?.[1] || '#5c6764';

// Agents: one simple shape with two eyes per origin. People: a silhouette. Automations: a flash.
const eyes = (y, color) => `<g fill="${color}"><rect x="36" y="${y}" width="8" height="15" rx="4"/><rect x="52" y="${y}" width="8" height="15" rx="4"/></g>`;
const ORIGIN_LOOKS = {
  studio: ['#5a68d8', c => `<rect x="19" y="23" width="58" height="50" rx="15" fill="#fff"/>${eyes(40, c)}`],
  builder: ['#1295aa', c => `<path d="M48 19a28 28 0 1 1-12 53l-15 5 5-15A28 28 0 0 1 48 19z" fill="#fff"/>${eyes(39, c)}`],
  sharepoint: ['#0a6375', c => `<path d="M26 18h30l16 16v44H26z" fill="#fff"/>${eyes(44, c)}`],
  foundry: ['#8a4fd0', c => `<path d="M48 16l28 16v32L48 80 20 64V32z" fill="#fff"/>${eyes(40, c)}`],
  microsoft: ['#3d4a46', c => `<rect x="25" y="25" width="46" height="46" rx="9" transform="rotate(45 48 48)" fill="#fff"/>${eyes(40, c)}`],
  org: ['#7d8884', c => `<path d="M20 73V48a28 28 0 0 1 56 0v25z" fill="#fff"/>${eyes(44, c)}`],
  partner: ['#b8407a', c => `<path d="M20 30h20a9 9 0 0 1 18 0h18v46H20z" fill="#fff"/>${eyes(46, c)}`],
  users: ['#0b7a5c', c => `<circle cx="48" cy="48" r="30" fill="#fff"/>${eyes(40, c)}`],
  automation: ['#ff7452', () => '<path d="M54 14 24 54h20l-4 28 32-42H51z" fill="#0b0f0d"/>']
};
const originLook = origin => ORIGIN_LOOKS[origin] || ORIGIN_LOOKS.org, sign = (color, content) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96"><rect width="96" height="96" rx="24" fill="${color}"/>${content}</svg>`);
export const originColor = origin => originLook(origin)[0];
export const originImage = origin => own(ORIGINS[origin]) || sign(originColor(origin), originLook(origin)[1](originColor(origin)));
// Power Platform. An image of config.json wins, by type (“Cloud flow”, “Canvas app”) or by kind (“Power Automate”, “Power Apps”).
const ITEM_LOOKS = {
  flow: [originColor('automation'), originLook('automation')[1](), 'Power Automate'], agent: [originColor('studio'), originLook('studio')[1](originColor('studio')), 'Copilot Studio'],
  app: ['#a8326c', '<rect x="20" y="22" width="56" height="52" rx="9" fill="#fff"/><path d="M20 38h56" stroke="#a8326c" stroke-width="5"/><g fill="#a8326c"><rect x="29" y="47" width="16" height="18" rx="4"/><rect x="51" y="47" width="16" height="7" rx="3"/><rect x="51" y="58" width="16" height="7" rx="3"/></g>', 'Power Apps'],
  site: ['#1295aa', '<g fill="none" stroke="#fff" stroke-width="6"><circle cx="48" cy="48" r="28"/><ellipse cx="48" cy="48" rx="12" ry="28"/><path d="M20 48h56"/></g>', 'Power Pages'], other: ['#7d8884', '<circle cx="48" cy="48" r="22" fill="#fff"/>', '']
};
export const itemColor = kind => ITEM_LOOKS[kind][0];
export const kindImage = kind => own(ITEM_LOOKS[kind][2]) || sign(...ITEM_LOOKS[kind]);
export const itemImage = x => own(ITEM_TYPES[normalize(x.type)] || x.type) || kindImage(x.kind);
const ENVIRONMENT_COLORS = { production: '#0b7a5c', default: '#3d4a46', sandbox: '#5c6764', trial: '#7d8884', developer: '#7d8884' };
export const environmentColor = type => ENVIRONMENT_COLORS[normalize(type)] || '#5c6764';
export const environmentImage = type => sign(environmentColor(type), '<g fill="#fff"><path d="M48 18 78 33 48 48 18 33z"/><path d="M18 47l30 15 30-15v6L48 68 18 53z"/><path d="M18 63l30 15 30-15v6L48 84 18 69z"/></g>');
// An agent on the color of its status.
export const statusImage = color => sign(color, `<circle cx="48" cy="48" r="30" fill="${inkOn(color)}"/>${eyes(40, color)}`);
// A publisher of the store: its image from config.json, else its first letter, always on the same color.
const BADGE_COLORS = ['#0b7a5c', '#5a68d8', '#b8407a', '#17758a', '#8a4fd0', '#c8434f', '#2b66b8', '#3d4a46'], letters = new Map();
// "agentIcons" in config.json: the images of agents from the store, by agent name. "Planiscope (EU)" also finds "Planiscope".
// An agent made in the organization never takes one: it could have the same name by chance.
const plain = name => normalize(name.replace(/\s*\([^()]*\)\s*$/, '')) || normalize(name);
let storeImages, storeSource;
export function storeImage(name) {
  if (!storeImages || storeSource !== config.agentIcons) { storeSource = config.agentIcons; storeImages = new Map(); for (const [n, image] of Object.entries(config.agentIcons || {})) if (PICTURE.test(image)) { storeImages.set(normalize(n), image); if (!storeImages.has(plain(n))) storeImages.set(plain(n), image); } }
  return storeImages.get(normalize(name)) || storeImages.get(plain(name)) || null;
}
export function publisherMark(name, agents = []) {
  if (own(name)) return own(name);
  for (const a of agents) if (storeImage(a.name)) return storeImage(a.name);
  if (!letters.has(name)) letters.set(name, sign(BADGE_COLORS[[...name].reduce((s, c) => (s * 31 + c.codePointAt(0)) % 9973, 7) % BADGE_COLORS.length], `<text x="48" y="67" font-family="Outfit,Segoe UI,sans-serif" font-weight="800" font-size="54" text-anchor="middle" fill="#fff">${(name.match(/[\p{L}\p{N}]/u)?.[0] || '·').toUpperCase()}</text>`));
  return letters.get(name);
}
export const publisherLabel = (name, agents) => withIcon(publisherMark(name, agents), name);
// An image named after the agent itself wins, for example "Researcher". Flows billed as Power Automate can have its image.
export const agentImage = a => own(a.name) || (['partner', 'microsoft'].includes(a.origin) && storeImage(a.name)) || (a.origin === 'automation' && a.details.every(r => r.product === 'Power Automate') && own('Power Automate')) || (a.origin === 'partner' && a.registry?.publisher ? publisherMark(a.registry.publisher) : originImage(a.origin));
export const personImage = (color = '#ffffff') => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96"><g fill="${color}"><circle cx="48" cy="28" r="20"/><path d="M10 92c0-22 15-37 38-37s38 15 38 37z"/></g></svg>`);
export const withIcon = (image, name) => h('span', { class: 'app' }, h('img', { src: image, alt: '', width: 22, height: 22 }), name);
export const agentLabel = (a, name) => withIcon(agentImage(a), name);
export const originLabel = origin => withIcon(originImage(origin), t(ORIGINS[origin]));
export const harnessTag = harness => harness && h('span', { class: `tag ${harness}` }, t(HARNESSES[harness]));
export const personLabelled = name => withIcon(personImage(config.colors.usage), name);

// For a drawing: always an image.
const drawn = new Map();
export function appImage(name) {
  if (own(name)) return own(name);
  if (!drawn.has(name)) {
    const color = appColor(name), ink = inkOn(color), letter = letterOf(name), badge = BADGES[letter];
    const content = badge ? `<image href="${appImage('Copilot app')}" width="72" height="72"/><circle cx="69" cy="69" r="27" fill="#fff"/><circle cx="69" cy="69" r="24" fill="${color}"/>${badge}`
      : `<rect width="96" height="96" rx="24" fill="${color}"/>${letter === 'cloud' ? CLOUD.replace('INK', ink) : `<text x="48" y="67" font-family="Outfit,Segoe UI,sans-serif" font-weight="800" font-size="54" text-anchor="middle" fill="${ink}">${letter}</text>`}`;
    drawn.set(name, 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96">${content}</svg>`));
  }
  return drawn.get(name);
}
export const appMark = name => h('span', { class: 'app' }, h('img', { src: appImage(name), alt: '', width: 24, height: 24 }), t(name));
