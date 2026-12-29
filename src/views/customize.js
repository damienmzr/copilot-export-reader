// Adjust the dashboard on screen, then save it: a page with your name on it, or a config.json for the repository.
import { t, tx } from '../i18n.js';
import { h, config, state, button, download, screen } from '../base.js';
import { readSettings, mergeSettings } from '../settings.js';
import { BLOCKS } from './overview.js';

const LOGO_BYTES = 300_000;
const COLORS = [['header', tx('Header')], ['usage', tx('Usage')], ['agents', tx('Agents')], ['credits', tx('Credits')]];
// While the fictional data is shown, its license count must not be saved.
const settings = () => ({ ...config, licenses: state.sample ? config.licenses : state.licenses, hideNames: state.hideNames });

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
    const check = (list, id, label) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: config[list].includes(id), onchange: e => change(list, e.target.checked ? [...config[list], id] : config[list].filter(x => x !== id)) }), label);
    const takeBack = async e => {
      const f = e.target.files[0]; if (!f) return; const saved = readSettings(await f.text()); e.target.value = '';
      if (!saved) { taken.textContent = t('No settings found in this file.'); return; }
      Object.assign(config, mergeSettings(config, saved, tabs.map(o => o.id), Object.keys(BLOCKS))); state.hideNames = config.hideNames; if (!state.sample) state.licenses = config.licenses;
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
      h('div', { class: 'intro' }, h('h2', {}, t('Make it your dashboard')), h('p', {}, t('The saved page keeps your settings, never your exports.')),
        h('div', { class: 'actions' }, button(t('Save my page'), () => download('copilot-dashboard.html', customPage(original), 'text/html'), 'primary'), button(t('Download config.json'), () => download('config.json', JSON.stringify(settings(), null, 2) + '\n', 'application/json')), button(t('Load my settings'), () => source.click())), source, taken),
      h('div', { class: 'pair' },
        h('section', { class: 'card form' }, h('h3', {}, t('Identity')), textField('title', t('Title'), t('Copilot usage')), textField('organization', t('Organization'), t('Name shown above the title')), field(t('Logo, 300 KB at most'), h('input', { type: 'file', accept: 'image/png,image/svg+xml,image/jpeg,image/webp', onchange: readLogo })), config.logo && button(t('Remove the logo'), () => change('logo', ''), 'link'), status, textField('note', t('Footer note'), t('Internal use'))),
        h('section', { class: 'card form' }, h('h3', {}, t('Colors and thresholds')),
          h('div', { class: 'colors' }, COLORS.map(([k, label]) => field(t(label), h('input', { type: 'color', value: config.colors[k], onchange: e => { config.colors[k] = e.target.value; screen.draw(); } })))),
          field(t('Assigned Copilot licenses'), h('input', { type: 'number', min: 1, value: state.licenses ?? '', placeholder: t('Billing > Licenses'), onchange: e => { state.licenses = Math.round(+e.target.value) || null; if (!state.sample) config.licenses = state.licenses; screen.draw(); } })),
          numberField('regularDays', t('Regular usage, from (active days)'), 2, 27), numberField('frequentDays', t('Frequent usage, from (active days)'), 3, 28), numberField('sharedAgentUsers', t('Agent used by several people, from'), 2, 1000), numberField('alertShare', t('Capacity and limits to watch, from (%)'), 1, 100))),
      h('div', { class: 'pair' },
        h('section', { class: 'card form' }, h('h3', {}, t('Tabs')), tabs.map(o => check('tabs', o.id, t(o.title)))),
        h('section', { class: 'card form' }, h('h3', {}, t('Blocks of the overview')), Object.entries(BLOCKS).map(([id, x]) => check('tiles', id, t(x.title)))))
    ];
  }
});
