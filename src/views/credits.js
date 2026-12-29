// Where credits go. Two admin centers, never added up.
import { t, tx, percent } from '../i18n.js';
import { sum, groupBy, creditCategory, CATEGORIES } from '../reader.js';
import { h, fileOf, credits, periodText, sourceText, personName, card, cardFor, tile, table, group } from '../base.js';
import { capacity, topConsumers, billedItems, CATEGORY_COLORS } from './overview.js';
import { bars, columns } from '../charts.js';

export const creditsView = {
  id: 'credits', title: tx('Credits'),
  draw() {
    const f = fileOf('pp-agents'), missing = !f && 'pp-agents', total = f && sum(f.rows, 'credits'), part = c => f && sum(f.rows.filter(r => creditCategory(r) === c), 'credits');
    const billing = () => [{ id: 'prepaid', name: t('Prepaid capacity'), color: 'var(--usage)' }, { id: 'payg', name: t('Pay-as-you-go'), color: 'var(--credits)' }], single = [{ id: 'credits', name: t('Credits'), color: 'var(--credits)' }];
    return [
      group('tiles four', tile({ title: t('Billed credits'), value: f && credits(total), note: f && `Copilot Studio, Power Automate, ${periodText(f)}`, color: 'var(--credits)', missing }),
        CATEGORIES.map(c => tile({ title: t(c), value: f && percent(part(c), total), note: f && t('{n} credits', { n: credits(part(c)) }), color: CATEGORY_COLORS[c], missing }))),
      group('pair', capacity(), topConsumers(8)),
      group('pair',
        cardFor('pp-environments', t('Credits per day'), f => {
          const days = groupBy(f.rows.filter(r => r.date), 'date', ['prepaid', 'payg']).map(d => ({ ...d, date: d.group })).sort((a, b) => a.date < b.date ? -1 : 1);
          return card(t('Credits per day'), t('All environments, {period}.', { period: periodText(f) }), days.length ? columns(days, billing()) : h('p', { class: 'note' }, t('No day with consumption in this export.')));
        }),
        cardFor('pp-environments', t('By environment'), f => card(t('By environment'), t('Credits consumed, {period}.', { period: periodText(f) }), bars(groupBy(f.rows, 'environment', ['prepaid', 'payg']).sort((x, y) => y.prepaid + y.payg - x.prepaid - x.payg).slice(0, 10).map(g => ({ ...g, name: g.group })), billing(), { format: credits })))),
      f && group('pair',
        card(t('By billed feature'), t('What Microsoft bills, {period}.', { period: periodText(f) }), bars(groupBy(f.rows, 'feature', ['credits']).filter(g => g.credits > 0).sort((x, y) => y.credits - x.credits).map(g => ({ ...g, name: g.group })), single, { format: credits })),
        cardFor('pp-users', t('By person'), f => card(t('By person'), `${sourceText(f)} ${t('Who used, not who pays.')}`, table('credit-users', groupBy(f.rows, 'user', ['credits', 'measured']), [{ title: t('Person'), get: g => personName(g.group) }, { title: t('Billable'), num: 1, main: 1, get: g => g.credits }, { title: t('Measured'), num: 1, get: g => g.measured }], { limit: 8 })))),
      f && card(t('All agents and automations'), t('Non-billed credits measure usage, for example usage covered by a license. Copilot Studio AI tools do not say whether an agent or a flow called them.'), table('items', billedItems(f), [
        { title: t('Name'), get: o => o.name }, { title: t('Category'), get: o => t(o.category) }, { title: t('Environment'), get: o => o.environment }, { title: t('Billed'), num: 1, main: 1, get: o => o.credits }, { title: t('Non-billed'), num: 1, get: o => o.nonBilled }]))
    ];
  }
};
