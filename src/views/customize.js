// Adjust the dashboard on screen, then save it: a page with your name on it, or a config.json for the repository.
import { t, tx } from '../i18n.js';
import { h, host, config, state, button, download, screen } from '../base.js';
import { readSettings, mergeSettings, DISPLAYS } from '../settings.js';
import { memory } from '../memory.js';
import { BLOCKS } from './overview.js';

const LOGO_BYTES = 300_000;
const COLORS = [['header', tx('Header')], ['usage', tx('Usage')], ['agents', tx('Agents')], ['credits', tx('Credits')]];
// Three levels, from the most drawn to the plainest, each with a small picture of itself.
const LEVEL_WORDS = { visual: [tx('Visual'), tx('Bubbles and silhouettes that move. To present.')], classic: [tx('Classic'), tx('Bars and columns, less movement. To follow month after month.')], figures: [tx('Figures'), tx('Numbers and tables, no drawing. To analyze.')] };
const LEVEL_PICTURES = {
  visual: (a, b, c) => `<circle cx="40" cy="38" r="25" fill="${a}"/><circle cx="79" cy="24" r="14" fill="${b}"/><circle cx="78" cy="55" r="16" fill="${c}"/><circle cx="104" cy="42" r="9" fill="${a}"/><circle cx="12" cy="61" r="7" fill="${b}"/>`,
  classic: (a, b, c) => `<rect x="8" y="9" width="104" height="14" rx="4" fill="${a}"/><rect x="8" y="31" width="74" height="14" rx="4" fill="${b}"/><rect x="8" y="53" width="42" height="14" rx="4" fill="${c}"/>`,
  figures: a => `<text x="8" y="40" font-family="Outfit,Segoe UI,sans-serif" font-weight="800" font-size="38" fill="${a}">85 %</text><g stroke="#b9c3bf" stroke-width="3"><path d="M8 52h104M8 61h104M8 70h104"/></g>`
};
const levelPicture = id => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 76" width="120" height="76">${LEVEL_PICTURES[id](config.colors.usage, config.colors.agents, config.colors.credits)}</svg>`);
// While the fictional data is shown, its license count must not be saved.
const settings = () => ({ ...config, keep: memory.working ? memory.on : config.keep, licenses: state.sample ? config.licenses : state.licenses, purchasedLicenses: state.sample ? config.purchasedLicenses : state.purchased, hideNames: state.hideNames });

// `original` is the page as it was opened, before any export: only the configuration is replaced.
export function customPage(original) {
  const json = JSON.stringify(settings()).replace(/</g, '\\u003c');
  return original.replace(/(<script type="application\/json" id="config">)[\s\S]*?(<\/script>)/, (_, a, b) => a + json + b);
}

export const customize = (tabs, original) => ({
  id: 'customize', title: tx('Customize'),
  draw() {
    const status = h('p', { class: 'note', role: 'status' }), change = (name, v) => { config[name] = v; screen.draw(); }, field = (label, input) => h('label', { class: 'field' }, h('span', {}, label), input);
    const textField = (name, label, example) => field(label, h('input', { type: 'text', value: config[name] || '', placeholder: example, maxlength: 160, onchange: e => change(name, e.target.value.trim()) }));
    const numberField = (name, label, min, max) => field(label, h('input', { type: 'number', min, max, value: config[name], onchange: e => change(name, Math.min(max, Math.max(min, Math.round(+e.target.value) || min))) }));
    // The sample has its own numbers of licenses: they never go into the settings.
    const licenseField = (label, name, setting) => field(label, h('input', { type: 'number', min: 1, value: state[name] ?? '', onchange: e => { state[name] = Math.round(+e.target.value) || null; if (!state.sample) config[setting] = state[name]; screen.draw(); } }));
    const check = (list, id, label) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: config[list].includes(id), onchange: e => change(list, e.target.checked ? [...config[list], id] : config[list].filter(x => x !== id)) }), label);
    const takeBack = async e => {
      const f = e.target.files[0]; if (!f) return; const saved = readSettings(await f.text()); e.target.value = '';
      if (!saved) { taken.textContent = t('No settings found in this file.'); return; }
      Object.assign(config, mergeSettings(config, saved, tabs.map(o => o.id), Object.keys(BLOCKS))); state.hideNames = config.hideNames; if (!state.sample) { state.licenses = config.licenses; state.purchased = config.purchasedLicenses; }
      screen.language(config.language); screen.draw(); document.getElementById('taken').textContent = t('Settings loaded: {file}', { file: f.name });
    };
    const taken = h('p', { id: 'taken', class: 'note', role: 'status' }), source = h('input', { type: 'file', accept: '.json,.html,application/json,text/html', hidden: true, onchange: takeBack });
    const readLogo = e => {
      const f = e.target.files[0]; if (!f) return;
      if (f.size > LOGO_BYTES) { status.textContent = t('This logo is over 300 KB: make it smaller first.'); return; }
      const reader = new FileReader(); reader.onload = () => change('logo', reader.result);
      reader.onerror = () => { status.textContent = t('This image cannot be read.'); }; reader.readAsDataURL(f);
    };
    return [
      h('div', { class: 'intro' }, h('h2', {}, t('Make it your dashboard')), h('p', {}, host ? t('Put config.json in the library: everyone then gets these settings.') : t('The saved page keeps your settings, never your exports.')),
        h('div', { class: 'actions' }, !host && button(t('Save my page'), () => download('copilot-dashboard.html', customPage(original), 'text/html'), 'primary'), button(t('Download config.json'), () => download('config.json', JSON.stringify(settings(), null, 2) + '\n', 'application/json'), host ? 'primary' : ''), button(t('Load my settings'), () => source.click())), source, taken),
      h('section', { class: 'card' }, h('h3', {}, t('Display')), h('div', { class: 'levels', role: 'group', 'aria-label': t('Display') }, DISPLAYS.map(id => h('button', { type: 'button', 'data-level': id, 'aria-pressed': String(id === (DISPLAYS.includes(config.display) ? config.display : 'visual')), onclick: () => { change('display', id); document.querySelector(`[data-level=${id}]`).focus({ preventScroll: true }); } }, h('img', { src: levelPicture(id), alt: '', width: 120, height: 76 }), h('b', {}, t(LEVEL_WORDS[id][0])), h('span', {}, t(LEVEL_WORDS[id][1])))))),
      h('div', { class: 'pair' },
        h('section', { class: 'card form' }, h('h3', {}, t('Identity and colors')), textField('title', t('Title'), t('Copilot usage')), textField('organization', t('Organization'), t('Name shown at the bottom of the page')), field(t('Logo, 300 KB at most'), h('input', { type: 'file', accept: 'image/png,image/svg+xml,image/jpeg,image/webp', onchange: readLogo })), config.logo && h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: config.logoOnWhite, onchange: e => change('logoOnWhite', e.target.checked) }), t('White background behind the logo')), config.logo && button(t('Remove the logo'), () => change('logo', ''), 'link'), status, textField('note', t('Footer note'), t('Internal use')),
          h('div', { class: 'colors' }, COLORS.map(([k, label]) => field(t(label), h('input', { type: 'color', value: config.colors[k], onchange: e => { config.colors[k] = e.target.value; screen.draw(); } }))))),
        h('section', { class: 'card form' }, h('h3', {}, t('Copilot licenses of the tenant')), licenseField(t('Purchased licenses'), 'purchased', 'purchasedLicenses'), licenseField(t('Assigned licenses'), 'licenses', 'licenses'),
          h('p', { class: 'note' }, t('Both numbers are in the Microsoft 365 admin center: Billing > Licenses > Microsoft 365 Copilot. No export contains them.')),
          h('h3', {}, t('Thresholds')), numberField('regularDays', t('Regular usage, from (active days)'), 2, 27), numberField('frequentDays', t('Frequent usage, from (active days)'), 3, 28), numberField('sharedAgentUsers', t('Agent used by several people, from'), 2, 1000), numberField('alertShare', t('Capacity and limits to watch, from (%)'), 1, 100))),
      h('div', { class: 'pair' },
        h('section', { class: 'card form' }, h('h3', {}, t('Tabs')), tabs.map(o => check('tabs', o.id, t(o.title)))),
        h('section', { class: 'card form' }, h('h3', {}, t('Blocks of the overview')), Object.entries(BLOCKS).map(([id, x]) => check('tiles', id, t(x.title)))))
    ];
  }
});
