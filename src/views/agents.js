// Which agents are used, and by how many people.
import { t, tx, num, longDate } from '../i18n.js';
import { sum } from '../reader.js';
import { config, fileOf, periodText, sourceText, personName, card, cardFor, tile, table, group } from '../base.js';
import { topAgents } from './overview.js';
import { bars } from '../charts.js';

const usersOf = a => (a.activeLicensed || 0) + (a.activeUnlicensed || 0);
export const agents = {
  id: 'agents', title: tx('Agents'),
  draw() {
    const f = fileOf('agents-agents'), missing = !f && 'agents-agents', count = test => f && num(f.rows.filter(test).length), color = 'var(--agents)', shared = config.sharedAgentUsers;
    return [
      group('tiles four',
        tile({ title: t('Agents used'), value: count(() => true), note: f && periodText(f), color, missing }),
        tile({ title: t('Shared agents'), value: count(a => usersOf(a) >= shared), note: t('at least {n} people', { n: shared }), color, missing }),
        tile({ title: t('Single-user agents'), value: count(a => usersOf(a) === 1), note: t('personal tools'), color, missing }),
        tile({ title: t('Responses sent'), value: f && num(sum(f.rows, 'responses')), note: t('by every agent in the report'), color, missing })),
      group('pair', topAgents(10), cardFor('agents-agents', t('Responses sent'), f => card(t('Responses sent'), t('The ten busiest agents, {period}.', { period: periodText(f) }), bars([...f.rows].sort((x, y) => y.responses - x.responses).slice(0, 10).map(a => ({ name: a.agent, v: a.responses })), [{ id: 'v', name: t('Responses'), color }])))),
      f && card(t('All agents'), sourceText(f), table('agents', f.rows, [
        { title: t('Agent'), get: a => a.agent }, { title: t('Creator'), get: a => a.creator }, { title: t('With a license'), num: 1, get: a => a.activeLicensed }, { title: t('Without a license'), num: 1, get: a => a.activeUnlicensed },
        { title: t('Responses'), num: 1, main: 1, get: a => a.responses }, { title: t('Last activity'), num: 1, get: a => a.lastActivity, show: longDate }], { limit: 15 })),
      group('pair',
        cardFor('agents-users', t('People, Agents report'), f => card(t('People, Agents report'), sourceText(f), table('agent-users', f.rows, [{ title: t('Person'), get: p => personName(p.user, p.name) }, { title: t('Agents'), num: 1, get: p => p.agentCount }, { title: t('Responses'), num: 1, main: 1, get: p => p.responses }], { limit: 8 }))),
        cardFor('registry-users', t('People, registry'), f => card(t('People, registry'), `${sourceText(f)} ${t('Every surface, Teams and SharePoint included: not comparable with the Agents report.')}`, table('registry', f.rows, [{ title: t('Person'), get: p => personName(p.user) }, { title: t('Agents'), num: 1, get: p => p.agentCount }, { title: t('Sessions'), num: 1, main: 1, get: p => p.sessions }], { limit: 8 }))))
    ];
  }
};
