// The list of people, with filters and a detail sheet. Exports are matched only when that is possible.
import { t, tx, num, longDate } from '../i18n.js';
import { peopleTable, profile, normalize, PROFILES } from '../reader.js';
import { h, config, state, fileOf, credits, periodText, personName, card, tile, table, group, missingExport, goTo, button } from '../base.js';
import { activeRows } from './overview.js';

const USAGES = {
  agents: [tx('Uses agents'), p => p.agents > 0],
  credits: [tx('Consumes credits'), p => (p.credits || 0) + (p.serviceCredits || 0) > 0],
  cowork: [tx('Uses Cowork'), p => p.tasks > 0],
  search: [tx('Uses Copilot Search'), p => p.searches > 0]
};

function openSheet(p) {
  const sheet = h('dialog', { class: 'sheet', 'aria-label': t('Usage details') }), fact = (label, value, format = num) => value != null && h('div', {}, h('dt', {}, label), h('dd', {}, format(value)));
  const status = p.licensed ? t('In the Copilot report: had a license in the last 180 days.') : p.licensed === false ? t('In the Copilot Chat report: no license.') : t('Not in the Copilot or Copilot Chat report.');
  sheet.append(h('h3', {}, personName(p.user, p.name)), h('p', { class: 'note' }, status),
    h('dl', {}, fact(t('Profile'), profile(p, config), t), fact(t('Active days'), p.activeDays), fact(t('Prompts'), p.prompts), fact(t('Agents used'), p.agents), fact(t('Agent responses'), p.responses), fact(t('Cowork tasks'), p.tasks), fact(t('Copilot Studio credits'), p.credits, credits), fact(t('Cowork and service credits'), p.serviceCredits, credits)),
    p.apps.length > 0 && h('div', {}, h('h4', {}, t('Last activity by app')), h('ul', { class: 'rows' }, p.apps.sort((a, b) => a.date < b.date ? 1 : -1).map(a => h('li', { class: !a.inPeriod && 'old' }, h('span', {}, t(a.name)), h('span', {}, longDate(a.date)))))),
    p.agentCredits.length > 0 && h('div', {}, h('h4', {}, t('Copilot Studio agents measured')), h('ul', { class: 'rows' }, p.agentCredits.map(a => h('li', {}, h('span', {}, a.name), h('span', {}, t('{a} billable out of {b}', { a: credits(a.credits), b: credits(a.measured) })))))),
    h('p', { class: 'note' }, t('Microsoft states that this data is not meant to evaluate a person.')), button(t('Close'), () => sheet.close(), 'primary'));
  sheet.addEventListener('close', () => sheet.remove()); sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });
  document.body.append(sheet); sheet.showModal();
}

export const users = {
  id: 'users', title: tx('Users'),
  draw() {
    const { rows, matched, excluded } = peopleTable(state.files), F = state.filters, withLicense = fileOf('copilot-users'), without = fileOf('chat-users');
    if (!rows.length) return card(t('All users'), null, missingExport('copilot-users'));
    const counter = h('p', { class: 'note', 'aria-live': 'polite' }), zone = h('div', {});
    const matches = p => {
      const q = normalize(F.search);
      return (!q || normalize(`${personName(p.user, p.name)} ${state.hideNames ? '' : p.user}`).includes(q)) && (!F.license || p.licensed === (F.license === 'yes')) && (!F.profile || F.profile.split('|').includes(profile(p, config))) && (!F.usage || USAGES[F.usage][1](p));
    };
    const fill = () => {
      const shown = rows.filter(matches); counter.textContent = t('{n} people out of {total}', { n: shown.length, total: rows.length });
      zone.replaceChildren(table('users', shown, [
        { title: t('Person'), get: p => personName(p.user, p.name) },
        { title: t('License'), get: p => p.licensed == null ? null : p.licensed ? t('Yes') : t('No') },
        { title: t('Profile'), get: p => profile(p, config), show: x => h('span', { class: `profile p${PROFILES.indexOf(x)}` }, t(x)) },
        { title: t('Active days'), num: 1, get: p => p.activeDays },
        { title: t('Prompts'), num: 1, main: 1, get: p => p.prompts },
        { title: t('Agents'), num: 1, get: p => p.agents },
        { title: t('Responses'), num: 1, get: p => p.responses },
        { title: t('Studio credits'), num: 1, get: p => p.credits, show: credits },
        { title: t('Cowork credits'), num: 1, get: p => p.serviceCredits, show: credits },
        { title: t('Last activity'), num: 1, get: p => p.lastActivity, show: longDate }
      ], { limit: 15, open: openSheet }));
    };
    const choice = (name, label, options) => h('select', { 'aria-label': label, onchange: e => { F[name] = e.target.value; fill(); } }, options.map(([v, x]) => h('option', { value: v, selected: F[name] === v }, x)));
    const usageTile = (usage, title, note, color, type) => tile({ title, value: num(rows.filter(USAGES[usage][1]).length), note, color, missing: !fileOf(type) && type, link: () => goTo('users', { usage }) });
    fill();
    return [
      group('tiles four',
        tile({ title: t('Active with a license'), value: withLicense && num(activeRows(withLicense).length), note: withLicense && periodText(withLicense), missing: !withLicense && 'copilot-users' }),
        tile({ title: t('Active without a license'), value: without && num(activeRows(without).length), note: without && periodText(without), missing: !without && 'chat-users' }),
        usageTile('agents', t('Use agents'), t('at least one response received'), 'var(--agents)', 'agents-users'),
        usageTile('credits', t('Consume credits'), t('Copilot Studio billable, or Cowork'), 'var(--credits)', 'pp-users')),
      card(t('All users'), t('Select a row to open the details. Select a header to sort.'),
        h('div', { class: 'filters' }, h('input', { type: 'search', placeholder: state.hideNames ? t('Person number') : t('Name or address'), 'aria-label': t('Search for a person'), value: F.search, oninput: e => { F.search = e.target.value; fill(); } }),
          choice('license', t('License'), [['', t('All licenses')], ['yes', t('With a license')], ['no', t('Without a license')]]),
          choice('profile', t('Profile'), [['', t('All profiles')], ...PROFILES.map(p => [p, t(p)]), [`${PROFILES[2]}|${PROFILES[3]}`, t('Regular or frequent')]]),
          choice('usage', t('Usage'), [['', t('All usages')], ...Object.entries(USAGES).map(([k, [label]]) => [k, t(label)])]), counter), zone),
      h('p', { class: 'note' }, t('Exports matched: {list}.', { list: matched.map(f => t(f.schema.title)).join(' · ') }), ' ', excluded.length > 0 && t('Not matched, because people are written differently: {list}.', { list: excluded.map(f => t(f.schema.title)).join(' · ') }), ' ', t('Active days and prompts come from the Copilot or Copilot Chat report. Agents and credits cover other periods.'))
    ];
  }
};
