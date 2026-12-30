// Presentation: full screen, black, one number and one drawing at a time.
import { t, tx, num } from './i18n.js';
import { h, state, fileOf, credits, periodText, activeRows, total, button, assigned } from './base.js';
import { palette, figure, small, share, plainShape, numberLines, figuresOnly } from './look.js';
import { ORIGINS, PUBLISHER_NAMES } from './reader.js';
import { originImage, kindImage } from './icons.js';
import { swarm, mix } from './swarm.js';
import { fleet, fleetGroups, publisherImage } from './views/fleet.js';
import { elementFacts, elementGroups } from './views/platform.js';
import { KINDS_OF_ITEM } from './platform.js';
import { bubbles, tiles, dots, calendar } from './shapes.js';
import { profileGroups, licenseGroups, appMarks, agentsByUse, agentsByCredits, byCategory, byOrigin, originCounts } from './links.js';
import { appsPerPerson, sharedAgents, reportedAgents, severalPeople, capacityOf, categoryShares, categoryWord } from './views/overview.js';

const EVERY = 7000;
function slidesOf(tones) {
  const team = fileOf('copilot-users'), chat = fileOf('chat-users'), used = fileOf('agents-agents'), billed = fileOf('pp-agents'), days = fileOf('pp-environments'), list = [], n = team && activeRows(team).length;
  const put = (name, title, file, value, options, facts, shape) => list.push({ name, title, period: file && [periodText(file), state.domain].filter(Boolean).join(' · '), value, options, facts, shape });
  if (team) {
    put(t('Licenses'), t('Active licenses'), team, assigned() ? n / assigned() * 100 : n, { format: assigned() ? share : num }, [[n, t('active')], [assigned(), t('licenses')], [total(team, 'prompts'), t('prompts')]], dots(profileGroups('copilot-users', tones.profiles)));
    put(t('Apps'), t('Copilot by app'), team, appsPerPerson(team), { after: t('apps per person, median') }, [], bubbles(appMarks('copilot-users', true)));
  }
  if (team && chat) { const groups = licenseGroups(tones.profiles[0], tones.usage); put(t('Candidates'), t('Candidates for a license'), chat, groups[1].count, {}, [[groups[0].count, t('licensed, no usage')]], dots(groups)); }
  const registry = fleet(), listed = fileOf('registry-agents');
  if (registry) put(t('Agent registry'), t('Agents in the registry'), listed, registry.all.length, {}, registry.publishers.filter(([id]) => id !== 'other').map(([id, agents]) => [agents.length, t(PUBLISHER_NAMES[id]), { icon: publisherImage(id) }]), dots(fleetGroups(registry, 'publisher', c => mix(c, '#ffffff', .3)), { look: 'icon', unit: tx('1 icon = {n} agents') }));
  if (used) put(t('Agents'), t('Agents used'), used, reportedAgents().length, {}, [[sharedAgents(), severalPeople()[0]], [fileOf('agents-users')?.rows.length, t('people')], [total(used, 'responses'), t('responses')], ...originCounts('responses').filter(([o]) => o !== 'unknown').map(([o, n]) => [n, t(ORIGINS[o]), { icon: originImage(o) }])], bubbles(agentsByUse(byOrigin(true))));
  const held = elementFacts();
  if (held) put(t('Power Platform'), t('Automations, apps and agents'), fileOf('pp-inventory'), held.items.length, {}, [...held.kinds.map(([id, l]) => [l.length, t(KINDS_OF_ITEM[id]), { icon: kindImage(id) }]), [held.environments.length, t('Environments')]], dots(elementGroups(held, 'place', c => mix(c, '#ffffff', .3)), { look: 'icon', unit: tx('1 icon = {n} elements') }));
  if (billed) { const parts = categoryShares(billed), colors = [tones.agents, tones.credits, tones.other]; put(t('Credits'), t('Copilot Studio credits'), billed, total(billed, 'credits'), { format: credits }, [1, 0, 2].filter(i => parts[i] > 0).map(i => [parts[i], categoryWord(i), { format: share, color: colors[i] }]), tiles(agentsByCredits(byCategory(tones)))); }
  const c = days && capacityOf(days);
  if (c?.days.length) put(t('Capacity'), t('Capacity used, {name}', { name: c.environment }), days, c.limit ? c.used / c.limit * 100 : c.used, { format: c.limit ? share : credits }, [[c.used, t('consumed'), { format: credits }], [c.limit, t('allocated')]], calendar(c.days, { color: tones.credits, line: tones.limit, limitName: t('allocated'), format: credits }));
  return list;
}

export const canPresent = () => ['copilot-users', 'agents-agents', 'registry-agents', 'pp-agents', 'pp-environments', 'pp-inventory'].some(fileOf);

export function present() {
  const tones = palette(true), slides = slidesOf(tones), tip = document.getElementById('tip'); if (!slides.length) return;
  let at = 0, playing = false, timer; const picture = figuresOnly() ? { host: h('div', { class: 'numbers' }), set(shape) { this.host.replaceChildren(numberLines(shape)); } } : swarm({ ink: tones.ink, paper: tones.paper, alive: true }), side = h('div', { class: 'side' });
  const play = button(t('Play'), () => { playing = !playing; play.textContent = playing ? t('Pause') : t('Play'); if (playing) turn(at + 1); else clearTimeout(timer); });
  const steps = h('nav', { 'aria-label': t('Slides') }, slides.map((s, i) => h('button', { type: 'button', onclick: () => turn(i) }, s.name)));
  function turn(i) {
    at = (i + slides.length) % slides.length; const s = slides[at]; state.replay = true;
    side.replaceChildren(h('div', {}, h('h2', {}, s.title), s.period && h('p', {}, s.period)), figure(s.value, { ...s.options, size: s.value >= 10000 ? 'giant long' : 'giant' }), small(s.facts)); picture.set(plainShape(s.shape, true), s.title);
    [...steps.children].forEach((b, k) => k === at ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')); steps.scrollTo({ left: steps.children[at].offsetLeft - steps.clientWidth / 2 });
    clearTimeout(timer); if (playing) timer = setTimeout(() => turn(at + 1), EVERY);
  }
  const d = h('dialog', { class: 'present', tabindex: -1, 'aria-label': t('Presentation'), onkeydown: e => { if (e.code === 'ArrowRight') turn(at + 1); if (e.code === 'ArrowLeft') turn(at - 1); } },
    h('div', { class: 'scene' }, side, picture.host), h('div', { class: 'controls' }, state.sample && h('p', { class: 'fictional' }, t('Fictional data')), steps, play, button(t('Close'), () => d.close())));
  const left = () => { if (!document.fullscreenElement) d.close(); };
  d.addEventListener('close', () => { clearTimeout(timer); document.removeEventListener('fullscreenchange', left); tip.hidden = true; document.body.append(tip); if (document.fullscreenElement) document.exitFullscreen(); d.remove(); });
  // Chrome refuses to put a dialog in full screen: the page goes first, then the dialog opens over it. Refused, it opens in the window.
  const open = () => { document.body.append(d); d.showModal(); d.focus(); turn(0); }, page = document.documentElement;
  if (!page.requestFullscreen) return open();
  page.requestFullscreen().then(() => document.addEventListener('fullscreenchange', left), () => {}).then(open);
}
