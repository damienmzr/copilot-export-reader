// Which licenses to take back, and who could use one.
import { t, tx, num } from '../i18n.js';
import { sum, profileCounts, PROFILES } from '../reader.js';
import { h, config, state, fileOf, tile, group, goTo } from '../base.js';
import { regularity, appUsage } from './overview.js';

export const licenses = {
  id: 'licenses', title: tx('Licenses'),
  draw() {
    const [NONE, OCCASIONAL, REGULAR, FREQUENT] = PROFILES, licensed = fileOf('copilot-users'), chat = fileOf('chat-users'), color = 'var(--credits)';
    const count = (f, ...names) => f && num(sum(profileCounts(f, config).filter(p => names.includes(p.name)), 'value')), list = (license, ...names) => () => goTo('users', { license, profile: names.join('|') });
    return [
      group('tiles four',
        tile({ title: t('Licensed, no usage'), value: count(licensed, NONE), note: t('No activity in the period. Check that the license is still assigned'), color, missing: !licensed && 'copilot-users', link: list('yes', NONE) }),
        tile({ title: t('Licensed, occasional usage'), value: count(licensed, OCCASIONAL), note: t('Under {n} active days. To support', { n: config.regularDays }), color, missing: !licensed && 'copilot-users', link: list('yes', OCCASIONAL) }),
        tile({ title: t('No license, regular usage'), value: count(chat, REGULAR, FREQUENT), note: t('At least {n} active days in Copilot Chat', { n: config.regularDays }), missing: !chat && 'chat-users', link: list('no', REGULAR, FREQUENT) }),
        tile({ title: t('No license, frequent usage'), value: count(chat, FREQUENT), note: t('At least {n} active days. First in line for a license', { n: config.frequentDays }), missing: !chat && 'chat-users', link: list('no', FREQUENT) })),
      group('pair', regularity('copilot-users', t('People with a license')), regularity('chat-users', t('People without a license'))),
      group('pair', appUsage('copilot-users', t('Apps, with a license')), appUsage('chat-users', t('Apps, without a license'))),
      licensed && state.licenses && h('p', { class: 'note' }, t('The Copilot report counts {rows} people for {licenses} assigned licenses: it keeps everyone who had a license in the last 180 days. No usage can also mean leave.', { rows: licensed.rows.length, licenses: state.licenses }))
    ];
  }
};
