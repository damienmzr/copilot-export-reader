// The list of people, with filters. A row opens the sheet of the person.
import { t, tx, num, longDate } from '../i18n.js';
import { profile, normalize, PROFILES } from '../reader.js';
import { h, config, state, credits, personName, card, table, missingExport, sources } from '../base.js';
import { everyone } from '../links.js';
import { appImage, personLabelled } from '../icons.js';
import { openSheet } from '../sheet.js';

const USAGES = {
  agents: [tx('Uses agents'), p => p.agents > 0],
  credits: [tx('Consumes credits'), p => (p.credits || 0) + (p.serviceCredits || 0) > 0],
  cowork: [tx('Uses Cowork'), p => p.tasks > 0],
  search: [tx('Uses Copilot Search'), p => p.searches > 0]
};
const usedApps = p => p.apps.filter(a => a.inPeriod);
const appRow = p => h('span', { class: 'app-row' }, usedApps(p).map(a => h('img', { src: appImage(a.name), alt: t(a.name), title: t(a.name), width: 20, height: 20 })));

export const users = {
  id: 'users', title: tx('People'),
  draw() {
    const { rows, matched, excluded } = everyone(), F = state.filters; if (!rows.length) return card(t('People'), null, missingExport('copilot-users'));
    const counter = h('p', { class: 'figure huge', 'aria-live': 'polite' }), zone = h('div', {});
    const matches = p => {
      const q = normalize(F.search);
      return (!q || normalize(`${personName(p.user, p.name)} ${state.hideNames ? '' : p.user}`).includes(q)) && (!F.license || p.licensed === (F.license === 'yes')) && (!F.profile || F.profile.split('|').includes(profile(p, config))) && (!F.usage || USAGES[F.usage][1](p));
    };
    const fill = () => {
      const shown = rows.filter(matches); counter.replaceChildren(num(shown.length), h('small', {}, t('people out of {total}', { total: rows.length })));
      zone.replaceChildren(table('users', shown, [
        { title: t('Person'), get: p => personName(p.user, p.name), show: x => personLabelled(x) },
        { title: t('License'), get: p => p.licensed == null ? null : p.licensed ? t('Yes') : t('No') },
        { title: t('Profile'), get: p => profile(p, config), show: x => h('span', { class: `profile p${PROFILES.indexOf(x)}` }, t(x)) },
        { title: t('Apps'), num: 1, get: p => usedApps(p).length || null, show: (_, p) => appRow(p) },
        { title: t('Active days'), num: 1, get: p => p.activeDays }, { title: t('Prompts'), num: 1, main: 1, get: p => p.prompts }, { title: t('Agents'), num: 1, get: p => p.agents }, { title: t('Responses'), num: 1, get: p => p.responses },
        { title: t('Studio credits'), num: 1, get: p => p.credits || null, show: credits }, { title: t('Cowork credits'), num: 1, get: p => p.serviceCredits, show: credits }, { title: t('Last activity'), num: 1, get: p => p.lastActivity, show: longDate }
      ], { limit: 20, open: p => openSheet({ type: 'person', id: p.user }) }));
    };
    const choice = (name, label, options) => h('select', { 'aria-label': label, onchange: e => { F[name] = e.target.value; fill(); } }, options.map(([v, x]) => h('option', { value: v, selected: F[name] === v }, x)));
    fill();
    return [h('div', { class: 'headline' }, counter), h('section', { class: 'card' },
      h('div', { class: 'filters' }, h('input', { type: 'search', placeholder: state.hideNames ? t('Person number') : t('Name or address'), 'aria-label': t('Search for a person'), value: F.search, oninput: e => { F.search = e.target.value; fill(); } }),
        choice('license', t('License'), [['', t('All licenses')], ['yes', t('With a license')], ['no', t('Without a license')]]),
        choice('profile', t('Profile'), [['', t('All profiles')], ...PROFILES.map(p => [p, t(p)]), [`${PROFILES[2]}|${PROFILES[3]}`, t('Regular or frequent')]]),
        choice('usage', t('Usage'), [['', t('All usages')], ...Object.entries(USAGES).map(([k, [label]]) => [k, t(label)])])), zone,
      sources(...matched), excluded.length > 0 && h('p', { class: 'source' }, t('Not matched, because people are written differently: {list}.', { list: excluded.map(f => t(f.schema.title)).join(' · ') })))];
  }
};
