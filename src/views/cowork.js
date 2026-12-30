// Cowork and the services billed by usage in Cost Management.
import { t, tx, num, percent, longDate } from '../i18n.js';
import { sum, distinct, groupBy } from '../reader.js';
import { h, fileOf, credits, personName, card, cardFor, table, group, sources, missingExport, total } from '../base.js';
import { findPerson } from '../links.js';
import { personImage, personLabelled } from '../icons.js';
import { inkOn } from '../swarm.js';
import { bars } from '../charts.js';
import { calendar } from '../shapes.js';
import { chart, headline, palette, share, threeShapes } from '../look.js';
import { openSheet } from '../sheet.js';

export const cowork = {
  id: 'cowork', title: tx('Cowork'),
  draw() {
    const w = fileOf('cowork-users'), s = fileOf('costs-services'), who = fileOf('costs-users'), sessions = fileOf('costs-sessions'), tones = palette(), tasks = w && total(w, 'tasks'), currency = s?.rows.find(r => r.currency)?.currency || '', main = w || who;
    if (!main && !s) return card(t('Cowork'), null, missingExport('cowork-users'));
    const costOf = r => who?.rows.find(x => x.user && x.user.toLowerCase() === r.user?.toLowerCase()), item = r => findPerson(r.user) && { type: 'person', id: r.user };
    const byTasks = () => w.rows.map(r => ({ name: personName(r.user, r.name), value: r.tasks, detail: t('{n} tasks', { n: r.tasks }), color: tones.usage, icon: personImage(inkOn(tones.usage)), plainIcon: personImage(tones.usage), item: item(r) })), byCredits = () => who.rows.map(r => ({ name: personName(r.user, r.name), value: r.credits, detail: t('{n} credits', { n: credits(r.credits) }), color: tones.credits, icon: personImage(inkOn(tones.credits)), plainIcon: personImage(tones.credits), item: item(r) }));
    const perDay = t('Cowork, estimated cost per day');
    return [
      headline(w ? tasks : total(s || who, 'credits'), { format: w ? num : credits, after: w ? t('Cowork tasks') : t('credits') }, [w && [w.rows.filter(r => r.tasks > 0).length, t('people')], w && [total(w, 'scheduledTasks') / (tasks || 1) * 100, t('scheduled'), { format: share }], s && [total(s, 'credits'), t('service credits'), { format: credits }], s && [`${num(total(s, 'cost'))} ${currency}`, t('estimated cost')]]),
      main && card(t('People'), null, chart(what => threeShapes(what === 'tasks' ? byTasks() : byCredits()), t('People'), { audiences: [w && ['tasks', t('By tasks')], who && ['credits', t('By credits')]].filter(Boolean), open: openSheet, tall: true, tabled: true }),
        table('cowork', main.rows, [{ title: t('Person'), get: r => personName(r.user, r.name), show: x => personLabelled(x) }, { title: t('Tasks'), num: 1, main: 1, get: r => r.tasks }, { title: t('Scheduled'), num: 1, get: r => r.scheduledTasks || null }, { title: t('Credits'), num: 1, get: r => costOf(r)?.credits, show: credits }, { title: t('Limit'), num: 1, get: r => costOf(r)?.limit }, { title: t('Last activity'), num: 1, get: r => r.lastActivity, show: longDate }], { limit: 10, can: r => findPerson(r.user), open: r => openSheet({ type: 'person', id: r.user }) }), sources(w, who)),
      sessions && card(perDay, null, chart({ days: [t('Days'), calendar(groupBy(sessions.rows, 'date', ['cost']).map(d => ({ date: d.group, value: d.cost })).sort((a, b) => a.date < b.date ? -1 : 1), { color: tones.credits, format: v => `${num(v, 2)} ${currency}` })] }, perDay), sources(sessions)),
      group('pair',
        cardFor('costs-services', t('By service'), f => card(t('By service'), null, table('services', f.rows, [{ title: t('Service'), get: r => r.service }, { title: t('People'), num: 1, get: r => r.users }, { title: t('Sessions'), num: 1, get: r => r.sessions }, { title: t('Credits'), num: 1, main: 1, get: r => r.credits, show: credits }]), h('p', { class: 'source' }, t('Your Microsoft invoices are authoritative.')))),
        cardFor('costs-policies', t('Spending limits'), f => card(t('Spending limits'), null, bars(f.rows.map(r => ({ name: r.policy, v: r.usedShare || 0, limit: r.limit })), [{ id: 'v', name: t('Share used'), color: tones.credits }], { max: 100, format: v => percent(v, 100), label: r => [percent(r.v, 100), h('small', {}, ' ', t('of {n}', { n: r.limit }))] })))),
      sessions && card(t('By AI model'), null, table('models', [...new Set(sessions.rows.map(r => r.model))].map(model => { const rows = sessions.rows.filter(r => r.model === model); return { model, sessions: distinct(rows, 'session'), cost: sum(rows, 'cost') }; }), [{ title: t('Primary model'), get: r => r.model }, { title: t('Sessions'), num: 1, get: r => r.sessions }, { title: t('Estimated cost'), num: 1, main: 1, get: r => r.cost }]))
    ];
  }
};
