// Where credits go. Two admin centers, never added up.
import { t, tx, percent } from '../i18n.js';
import { groupBy, distinct, HARNESSES } from '../reader.js';
import { h, fileOf, credits, personName, card, cardFor, table, group, sources, missingExport, total } from '../base.js';
import { agentsByCredits, allAgents, byCategory, agentName, findPerson } from '../links.js';
import { agentLabel, personLabelled, harnessTag } from '../icons.js';
import { bars } from '../charts.js';
import { calendar, tiles, bubbles, strips } from '../shapes.js';
import { chart, headline, palette, share } from '../look.js';
import { openSheet } from '../sheet.js';
import { capacityOf, categoryShares, categoryWord } from './overview.js';

function capacityCard(f, tones) {
  const c = capacityOf(f), title = c.limit ? t('Capacity used, {name}', { name: c.environment }) : t('Credits this month, {name}', { name: c.environment || '' });
  if (!c.days.length) return card(t('Capacity used'), null, h('p', { class: 'note' }, t('No day with consumption in this export.')));
  return card(title, null, headline(c.limit ? c.used / c.limit * 100 : c.used, { format: c.limit ? share : credits }, c.limit ? [[c.used, t('consumed'), { format: credits }], [c.limit, t('allocated')]] : []),
    chart({ days: [t('Days'), calendar(c.days, { color: tones.credits, line: tones.limit, limitName: t('allocated'), format: credits })] }, title), sources(f));
}

export const creditsView = {
  id: 'credits', title: tx('Credits'),
  draw() {
    const f = fileOf('pp-agents'), days = fileOf('pp-environments'), tones = palette(), colors = [tones.agents, tones.credits, tones.other], data = agentsByCredits(byCategory(tones)), one = [{ id: 'v', name: t('Credits'), color: tones.credits }], name = t('Agents and automations');
    const parts = f && categoryShares(f), top = f && data.map(d => d.value).sort((a, b) => b - a).slice(0, 3).reduce((s, v) => s + v, 0) / (total(f, 'credits') || 1) * 100;
    return [
      f && headline(total(f, 'credits'), { format: credits, after: t('billed credits') }, [...[1, 0, 2].filter(i => parts[i] > 0).map(i => [parts[i], categoryWord(i), { format: share, color: colors[i] }]), [top, t('for the top 3'), { format: share }]]),
      f ? card(name, null, chart({ tiles: [t('Tiles'), tiles(data)], bubbles: [t('Bubbles'), bubbles(data)], bars: [t('Bars'), strips(data)] }, name, { open: openSheet, tall: true, tabled: true }), table('items', allAgents().filter(a => a.credits != null), [
        { title: t('Name'), get: agentName, show: (x, a) => agentLabel(a, x) }, { title: t('Category'), get: a => t(a.category) }, { title: t('Harness'), get: a => a.harness && t(HARNESSES[a.harness]), show: (_, a) => harnessTag(a.harness) }, { title: t('Environment'), get: a => a.environments.join(', ') }, { title: t('People'), num: 1, get: a => a.people.length || null }, { title: t('Billed'), num: 1, main: 1, get: a => a.credits, show: credits }, { title: t('Non-billed'), num: 1, get: a => a.nonBilled || null, show: credits }], { limit: 10, open: a => openSheet({ type: 'agent', id: a.id }) }), sources(f)) : card(name, null, missingExport('pp-agents')),
      days ? capacityCard(days, tones) : card(t('Capacity used'), null, missingExport('pp-environments')),
      group('pair',
        cardFor('pp-environments', t('By environment'), f => card(t('By environment'), null, bars(groupBy(f.rows, 'environment', ['prepaid', 'payg']).map(g => ({ name: g.group, v: g.prepaid + g.payg })).sort((a, b) => b.v - a.v).slice(0, 10), one, { format: credits }))),
        cardFor('pp-agents', t('By billed feature'), f => card(t('By billed feature'), null, bars(groupBy(f.rows, 'feature', ['credits']).filter(g => g.credits > 0).sort((x, y) => y.credits - x.credits).map(g => ({ name: g.group || t('not specified'), v: g.credits })), one, { format: credits, label: r => [credits(r.v), h('small', {}, ' ', percent(r.v, total(f, 'credits')))] })))),
      cardFor('pp-users', t('By person'), f => card(t('By person'), null, table('credit-users', groupBy(f.rows.filter(r => r.user), 'user', ['credits', 'measured']).map(g => ({ ...g, agents: distinct(f.rows.filter(r => r.user === g.group), 'agentId') })), [{ title: t('Person'), get: g => personName(g.group, findPerson(g.group)?.name), show: x => personLabelled(x) }, { title: t('Agents'), num: 1, get: g => g.agents }, { title: t('Billable'), num: 1, main: 1, get: g => g.credits, show: credits }, { title: t('Measured'), num: 1, get: g => g.measured, show: credits }], { limit: 10, can: g => findPerson(g.group), open: g => openSheet({ type: 'person', id: g.group }) }), sources(f)))
    ];
  }
};
