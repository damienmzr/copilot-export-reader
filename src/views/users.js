// The list of people, with filters. A row opens the sheet of the person.
import { t, tx, num, longDate } from '../i18n.js';
import { profile, normalize, sum, PROFILES } from '../reader.js';
import { h, config, state, credits, personName, card, table, missingExport, sources } from '../base.js';
import { everyone } from '../links.js';
import { appImage, personLabelled } from '../icons.js';
import { small } from '../look.js';
import { openSheet } from '../sheet.js';

const USAGES = {
  agents: [tx('Uses agents'), p => p.agents > 0],
  credits: [tx('Consumes credits'), p => (p.credits || 0) + (p.serviceCredits || 0) > 0],
  cowork: [tx('Uses Cowork'), p => p.tasks > 0],
  search: [tx('Uses Copilot Search'), p => p.searches > 0]
};
const NONE = '\u0000';                    // no department: a value no directory contains
const usedApps = p => p.apps.filter(a => a.inPeriod);
const appRow = p => h('span', { class: 'app-row' }, usedApps(p).map(a => h('img', { src: appImage(a.name), alt: t(a.name), title: t(a.name), width: 20, height: 20 })));

export const users = {
  id: 'users', title: tx('People'),
  draw() {
    const { rows, matched, excluded } = everyone(), F = state.filters, valuesOf = name => [...new Set(rows.map(p => p[name]).filter(Boolean))].sort((a, b) => a.localeCompare(b)), domains = valuesOf('domain'), departments = valuesOf('department'); if (!rows.length) return card(t('People'), null, missingExport('copilot-users'));
    // A value of another set of files would leave the list empty without a word.
    if (!domains.includes(F.domain)) F.domain = ''; if (F.department !== NONE && !departments.includes(F.department)) F.department = '';
    const counter = h('p', { class: 'figure huge', 'aria-live': 'polite' }), zone = h('div', {}), figures = h('div', {});
    const matches = p => {
      const q = normalize(F.search);
      return (!q || normalize(`${personName(p.user, p.name)} ${state.hideNames ? '' : p.user}`).includes(q)) && (!F.license || p.licensed === (F.license === 'yes')) && (!F.profile || F.profile.split('|').includes(profile(p, config))) && (!F.usage || USAGES[F.usage][1](p)) && (!F.domain || p.domain === F.domain) && (!F.department || (p.department || NONE) === F.department);
    };
    const fill = () => {
      const shown = rows.filter(matches); counter.replaceChildren(num(shown.length), h('small', {}, t('people out of {total}', { total: rows.length })));
      // One figure per report: two sources are never added up.
      figures.replaceChildren(small([[shown.filter(p => p.active).length, t('active people')], ...[[true, t('in the Copilot report'), t('prompts with a license')], [false, t('in the Copilot Chat report'), t('prompts without a license')]].flatMap(([v, people, prompts]) => { const l = shown.filter(p => p.licensed === v); return l.length ? [[l.length, people], [sum(l, 'prompts'), prompts]] : []; }), [sum(shown, 'credits') || null, t('Studio credits'), { format: credits }], [sum(shown, 'serviceCredits') || null, t('Cowork credits'), { format: credits }]]));
      zone.replaceChildren(table('users', shown, [
        { title: t('Person'), get: p => personName(p.user, p.name), show: x => personLabelled(x) },
        departments.length > 0 && { title: t('Department'), get: p => p.department },
        { title: t('License'), get: p => p.licensed == null ? null : p.licensed ? t('Yes') : t('No') },
        { title: t('Profile'), get: p => profile(p, config), show: x => h('span', { class: `profile p${PROFILES.indexOf(x)}` }, t(x)) },
        { title: t('Apps'), num: 1, get: p => usedApps(p).length || null, show: (_, p) => appRow(p) },
        { title: t('Active days'), num: 1, get: p => p.activeDays }, { title: t('Prompts'), num: 1, main: 1, get: p => p.prompts }, { title: t('Agents'), num: 1, get: p => p.agents }, { title: t('Responses'), num: 1, get: p => p.responses },
        { title: t('Studio credits'), num: 1, get: p => p.credits || null, show: credits }, { title: t('Cowork credits'), num: 1, get: p => p.serviceCredits, show: credits }, { title: t('Last activity'), num: 1, get: p => p.lastActivity, show: longDate }
      ].filter(Boolean), { limit: 20, open: p => openSheet({ type: 'person', id: p.user }) }));
    };
    const choice = (name, label, options) => h('select', { 'aria-label': label, onchange: e => { F[name] = e.target.value; fill(); } }, options.map(([v, x]) => h('option', { value: v, selected: F[name] === v }, x)));
    fill();
    return [h('div', { class: 'headline' }, counter, figures), h('section', { class: 'card' },
      h('div', { class: 'filters' }, h('input', { type: 'search', placeholder: state.hideNames ? t('Person number') : t('Name or address'), 'aria-label': t('Search for a person'), value: F.search, oninput: e => { F.search = e.target.value; fill(); } }),
        choice('license', t('License'), [['', t('All licenses')], ['yes', t('With a license')], ['no', t('Without a license')]]),
        choice('profile', t('Profile'), [['', t('All profiles')], ...PROFILES.map(p => [p, t(p)]), [`${PROFILES[2]}|${PROFILES[3]}`, t('Regular or frequent')]]),
        choice('usage', t('Usage'), [['', t('All usages')], ...Object.entries(USAGES).map(([k, [label]]) => [k, t(label)])]),
        domains.length > 1 && choice('domain', t('Domain'), [['', t('All domains')], ...domains.map(x => [x, x])]),
        departments.length > 0 && choice('department', t('Department'), [['', t('All departments')], ...departments.map(x => [x, x]), rows.some(p => !p.department) && [NONE, t('Without a department')]].filter(Boolean))), zone,
      sources(...matched), excluded.length > 0 && h('p', { class: 'source' }, t('Not matched, because people are written differently: {list}.', { list: excluded.map(f => t(f.schema.title)).join(' · ') })))];
  }
};
