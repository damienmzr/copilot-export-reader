// Cowork and the services billed by usage in Cost Management.
import { t, tx, num, percent, longDate } from '../i18n.js';
import { sum, distinct } from '../reader.js';
import { h, fileOf, credits, periodText, sourceText, personName, card, cardFor, tile, table, group } from '../base.js';
import { costPerDay } from './overview.js';
import { bars } from '../charts.js';

export const cowork = {
  id: 'cowork', title: tx('Cowork'),
  draw() {
    const w = fileOf('cowork-users'), s = fileOf('costs-services'), sessions = fileOf('costs-sessions'), tasks = w && sum(w.rows, 'tasks'), scheduled = w && sum(w.rows, 'scheduledTasks'), currency = s?.rows.find(r => r.currency)?.currency || '', color = 'var(--credits)';
    return [
      group('tiles four',
        tile({ title: t('People on Cowork'), value: w && num(w.rows.filter(r => r.tasks > 0).length), note: w && periodText(w), missing: !w && 'cowork-users' }),
        tile({ title: t('Tasks'), value: w && num(tasks), note: w && t('{n} scheduled, {share}', { n: scheduled, share: percent(scheduled, tasks) }), missing: !w && 'cowork-users' }),
        tile({ title: t('Service credits'), value: s && credits(sum(s.rows, 'credits')), note: s && periodText(s), color, missing: !s && 'costs-services' }),
        tile({ title: t('Estimated cost'), value: s && `${num(sum(s.rows, 'cost'))} ${currency}`, note: t('Your Microsoft invoices are authoritative'), color, missing: !s && 'costs-services' })),
      group('pair', costPerDay(), cardFor('costs-services', t('By service'), f => card(t('By service'), sourceText(f), bars(f.rows.map(r => ({ name: r.service, v: r.credits })).sort((a, b) => b.v - a.v), [{ id: 'v', name: t('Credits'), color }], { format: credits }),
        table('services', f.rows, [{ title: t('Service'), get: r => r.service }, { title: t('People'), num: 1, get: r => r.users }, { title: t('Sessions'), num: 1, get: r => r.sessions }, { title: t('Estimated cost'), num: 1, main: 1, get: r => r.cost }])))),
      cardFor('costs-policies', t('Spending limits'), f => card(t('Spending limits'), t('Share of the monthly limit already used, {period}.', { period: periodText(f) }), bars(f.rows.map(r => ({ name: r.policy, v: r.usedShare || 0, limit: r.limit })), [{ id: 'v', name: t('Share used'), color }], { max: 100, format: v => percent(v, 100), label: r => [percent(r.v, 100), h('small', {}, ' ', t('of {n}', { n: r.limit }))] }))),
      group('pair',
        cardFor('cowork-users', t('Tasks per person'), f => card(t('Tasks per person'), `${sourceText(f)} ${t('A scheduled task consumes without any action from the person.')}`, table('cowork', f.rows, [{ title: t('Person'), get: r => personName(r.user, r.name) }, { title: t('Tasks'), num: 1, main: 1, get: r => r.tasks }, { title: t('Scheduled'), num: 1, get: r => r.scheduledTasks }, { title: t('Last activity'), num: 1, get: r => r.lastActivity, show: longDate }], { limit: 8 }))),
        cardFor('costs-users', t('Credits per person'), f => card(t('Credits per person'), sourceText(f), table('cost-users', f.rows, [{ title: t('Person'), get: r => personName(r.user, r.name) }, { title: t('Credits'), num: 1, main: 1, get: r => r.credits, show: credits }, { title: t('Limit'), num: 1, get: r => r.limit }, { title: t('Sessions'), num: 1, get: r => r.sessions }], { limit: 8 })))),
      sessions && card(t('By AI model'), `${sourceText(sessions)} ${t('Distinct sessions: a scheduled task keeps the same ID from one day to the next.')}`, table('models', [...new Set(sessions.rows.map(r => r.model))].map(model => { const rows = sessions.rows.filter(r => r.model === model); return { model, sessions: distinct(rows, 'session'), cost: sum(rows, 'cost') }; }), [{ title: t('Primary model'), get: r => r.model }, { title: t('Sessions'), num: 1, get: r => r.sessions }, { title: t('Estimated cost'), num: 1, main: 1, get: r => r.cost }]))
    ];
  }
};
