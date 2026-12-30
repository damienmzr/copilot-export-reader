// Adoption: which apps, how often, and who should have a license.
import { t, tx, num, percent } from '../i18n.js';
import { profile, isActive, median, PROFILES } from '../reader.js';
import { h, config, state, screen, fileOf, card, table, group, sources, missingExport, activeRows, total, goTo, button } from '../base.js';
import { appsOf, appMarks, profileGroups, licenseGroups } from '../links.js';
import { appMark } from '../icons.js';
import { bubbles, strips, dots } from '../shapes.js';
import { chart, headline, share, palette } from '../look.js';
import { openSheet } from '../sheet.js';
import { appsPerPerson } from './overview.js';

const WITH = 'copilot-users', WITHOUT = 'chat-users';

// The apps of each profile: what frequent users open and occasional ones do not.
function appTable(f, chat) {
  const apps = f ? appsOf(WITH) : [], others = chat ? appsOf(WITHOUT) : [], names = [...new Set([...apps, ...others].map(a => a.name))], rowsOf = (list, name) => list.find(a => a.name === name)?.rows || [];
  const kind = r => profile({ ...r, active: isActive(r, f.period) }, config), n = f && activeRows(f).length, heat = x => h('span', { class: 'heat', style: `--p:${Math.round(x * 100)}%` }, percent(x, 1));
  const byProfile = f ? PROFILES.slice(1).map(p => { const size = f.rows.filter(r => kind(r) === p).length; return { title: t(p), num: 1, get: x => size && rowsOf(apps, x).length ? rowsOf(apps, x).filter(r => kind(r) === p).length / size : null, show: heat }; }) : [];
  return table('apps', names, [
    { title: t('App'), get: x => t(x), show: (_, x) => appMark(x) },
    f && { title: t('With a license'), num: 1, main: 1, get: x => rowsOf(apps, x).length || null }, f && { title: '%', num: 1, get: x => rowsOf(apps, x).length / n || null, show: x => percent(x, 1) }, ...byProfile,
    chat && { title: t('Without a license'), num: 1, main: !f, get: x => rowsOf(others, x).length || null }
  ].filter(Boolean), { open: x => openSheet({ type: 'app', id: x }) });
}

export const adoption = {
  id: 'adoption', title: tx('Adoption'),
  draw() {
    const f = fileOf(WITH), chat = fileOf(WITHOUT), tones = palette(); if (!f && !chat) return card(t('Apps'), null, missingExport(WITH));
    const n = f && activeRows(f).length, rate = f && state.licenses, seen = (license, ...names) => () => goTo('users', { license, profile: names.join('|') }), audiences = [f && [WITH, t('With a license')], chat && [WITHOUT, t('Without a license')]].filter(Boolean);
    return [
      headline(rate ? n / rate * 100 : n ?? activeRows(chat).length, { format: rate ? share : num, after: rate ? t('active licenses') : t('active people') },
        [f && [n, t('active with a license')], f && rate && state.purchased >= state.licenses && [state.purchased - state.licenses, t('licenses to assign, out of {n} purchased', { n: num(state.purchased) })], chat && [activeRows(chat).length, t('active without a license')], f && [median(activeRows(f).map(r => r.activeDays || 0)), t('active days, median')], f && [appsPerPerson(f), t('apps per person, median')], f && [total(f, 'prompts') / Math.max(1, n), t('prompts per person')]],
        f && h('label', { class: 'field inline' }, h('span', {}, t('Assigned licenses')), h('input', { type: 'number', min: 1, value: state.licenses ?? '', onchange: e => { state.licenses = Math.round(+e.target.value) || null; screen.draw(); } }))),
      card(t('Apps'), null, chart(type => ({ bubbles: [t('Bubbles'), bubbles(appMarks(type))], bars: [t('Bars'), strips(appMarks(type))] }), t('Apps'), { audiences, open: openSheet, tall: true, tabled: true }), appTable(f, chat), sources(f, chat), h('p', { class: 'source' }, t('People who used the app at least once. The export gives no volume per app.'))),
      card(t('Regularity'), null, chart(type => ({ dots: [t('People'), dots(profileGroups(type, tones.profiles))] }), t('Regularity'), { audiences, open: openSheet, tall: true }), h('p', { class: 'source' }, t('Regular: {a} active days or more. Frequent: {b} or more.', { a: config.regularDays, b: config.frequentDays }))),
      f && chat && card(t('Licenses to move'), null, chart({ dots: [t('People'), dots(licenseGroups(tones.profiles[0], tones.usage))] }, t('Licenses to move'), { open: openSheet, tall: true }), group('actions', button(t('List without usage'), seen('yes', PROFILES[0])), button(t('List of candidates'), seen('no', PROFILES[2], PROFILES[3]))), h('p', { class: 'source' }, t('No usage: out of {rows} people followed, former licenses included.', { rows: f.rows.length })))
    ];
  }
};
