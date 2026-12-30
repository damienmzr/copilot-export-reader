// Entirely fictional data, in the shape of the real exports and with their traps. Same seed, same files.
// Two sets with the same numbers: examples/csv/en (English headers) and examples/csv/fr (as a French admin center writes them).
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { schemas } from '../tools/schemas.mjs';

const TODAY = Date.UTC(2026, 11, 29);
const two = n => String(n).padStart(2, '0');
const day = n => new Date(TODAY - n * 864e5);                     // n days before the export date
const iso = n => day(n).toISOString().slice(0, 10);
const guid = s => createHash('md5').update(s).digest('hex').replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5');
const longCode = s => createHash('sha512').update(s).digest('base64').slice(0, 64);

const TEXTS = {
  fr: {
    months: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'],
    weekdays: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],
    surnames: 'Fictif Exemple Modele Specimen Essai Maquette Gabarit Patron Echantillon Prototype Brouillon Croquis Esquisse Canevas Calque Ebauche Demo Factice Simule Invente Imagine Theorique Hypothese', domain: 'exemple.test', subsidiary: 'filiale.test',
    departments: ['Direction financière', 'Direction commerciale', 'Ressources humaines', 'Systèmes d’information', 'Juridique', 'Relation client', 'Communication', 'Achats'],
    agents: ['Questions RH', 'Aide informatique', 'Notes de frais', 'Researcher', 'Analyst', 'Relecture de contrats', 'Accueil des nouveaux', 'Fiches produits', 'Veille réglementaire', 'Préparation des comités', 'Traduction technique', 'Réponses aux appels d’offres', 'Prompt Coach', 'Suivi des chantiers', 'Synthèse de réunions', 'Plan de communication', 'Rédaction d’e-mails', 'Tri de ma messagerie', 'Analyse des ventes', 'Questions d’audit', 'Idées d’ateliers', 'Résumé de lectures', 'Contrôle orthographique', 'Budget de service', 'Quiz sécurité', 'Agenda partagé', 'Fiche de poste', 'Compte rendu express', 'Essai de Sam', 'Test du mardi', 'Copie de Questions RH', 'Nouvel agent'],
    flows: ['Tri des factures entrantes', 'Classement des e-mails', 'Relance des dossiers', 'Contrôle des pièces', 'Résumé des tickets'],
    creators: { org: 'Agent créé par votre organisation', me: 'Agent créé par l’utilisateur(-trice)', ms: 'Agent créé par Microsoft Corporation' },
    environments: ['Production', 'Production RH', 'Développement métier', 'Environnement par défaut', 'Développement'],
    policies: [['Pilotes Cowork', 'Groupe Pilotes'], ['Applications internes', 'Toute l’organisation']], billing: 'Paiement à l’utilisation', active: 'Active', yes: 'Oui',
    apps: ['Réservation de salles', 'Suivi des visites', 'Demande de matériel', 'Annuaire des compétences', 'Boîte à idées', 'Planning des astreintes', 'Prêt de véhicules'], states: ['Brouillon', 'Publiée'],
    power: { values: { 'Canvas app': 'Application canevas', 'Model-driven app': 'Application pilotée par modèle', 'Cloud flow': 'Flux de cloud', 'Agent flow': 'Flux d’assistant', 'Power Pages site': 'Site', Available: 'Disponible', Activated: 'Activé', Deactivated: 'Désactivé', Suspended: 'Suspendu', Default: 'Par défaut', Sandbox: 'Bac à sable', Developer: 'Développeur', Yes: 'Oui', No: 'Non' },
      canvas: ['Demande de congés', 'Inventaire du matériel', 'Constat sur site', 'Suivi des visiteurs', 'Contrôle des extincteurs', 'Carnet de bord', 'Réservation de parking', 'Essai d’application'], model: ['Gestion des dossiers', 'Portefeuille de projets', 'Suivi des fournisseurs'], flows: ['Rappel de réunion', 'Archivage des pièces jointes', 'Alerte de stock', 'Validation des achats', 'Copie des contacts', 'Relevé du lundi', 'Enregistrement des formulaires', 'Nouvel arrivant', 'Sauvegarde des listes', 'Avis de livraison', 'Essai de flux', 'Synthèse hebdomadaire', 'Mise à jour du planning', 'Accusé de réception', 'Publication des actualités', 'Copie de Rappel de réunion'], agentFlows: ['Ouverture de ticket', 'Recherche de dossier'], sites: ['Portail fournisseurs'], groups: ['Production', 'Développement'] },
    unused: ['Suivi des formations', 'Essai de janvier', 'Glossaire interne'], acronym: 'Développez chaque sigle à sa première apparition.',
    instructions: name => `Vous êtes l’agent « ${name} ».\n\nObjectif\nAider les équipes sur leurs demandes du quotidien, en français simple.\n\nSources\nRépondez uniquement à partir des documents reliés à l’agent. Citez le titre du document utilisé.\n\nRègles\n1. Si la réponse n’est pas dans les documents, dites-le et indiquez le service à contacter.\n2. Ne donnez jamais d’information sur une personne.\n3. Répondez en cinq phrases au plus, puis proposez une suite.\n\nTon\nPrécis, courtois, sans jargon.\n\nContact\nalix.fictif@exemple.test`, description: name => `Agent fictif « ${name} », pour l’exemple. Contact : alix.fictif@exemple.test`, uploads: 'Guide fictif.pdf;Modèles de réponses.docx',
    files: { users: 'Utilisateurs', pairs: 'Utilisateurs_et_agents', apps: 'Toutes les applications.csv', directory: 'Utilisateurs Entra.csv', inventory: 'Stock.csv', requests: ['Utilisateur avec une licence pour la demande Power Platform', 'Utilisateur sans licence pour la demande Power Platform', 'Flux avec une licence par flux de demande Power Platform'] }
  },
  en: {
    months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    weekdays: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    surnames: 'Fictional Example Model Specimen Trial Mockup Template Pattern Sample Prototype Draft Sketch Outline Canvas Tracing Rough Demo Dummy Simulated Invented Imagined Theoretical Hypothesis', domain: 'example.test', subsidiary: 'subsidiary.test',
    departments: ['Finance', 'Sales', 'Human Resources', 'Information Technology', 'Legal', 'Customer Service', 'Communications', 'Purchasing'],
    agents: ['HR Questions', 'IT Help', 'Expense Reports', 'Researcher', 'Analyst', 'Contract Review', 'New Hire Welcome', 'Product Sheets', 'Regulatory Watch', 'Committee Preparation', 'Technical Translation', 'Tender Responses', 'Prompt Coach', 'Site Follow-up', 'Meeting Summary', 'Communication Plan', 'Email Writing', 'My Inbox Sorter', 'Sales Analysis', 'Audit Questions', 'Workshop Ideas', 'Reading Digest', 'Spell Checker', 'Department Budget', 'Security Quiz', 'Shared Calendar', 'Job Description', 'Quick Minutes', 'Sam’s Trial', 'Tuesday Test', 'Copy of HR Questions', 'New Agent'],
    flows: ['Incoming Invoice Sorting', 'Email Filing', 'Case Reminders', 'Document Checks', 'Ticket Summary'],
    creators: { org: 'Agent created by your organization', me: 'Agent created by user', ms: 'Agent created by Microsoft Corporation' },
    environments: ['Production', 'HR Production', 'Business Development', 'Default Environment', 'Development'],
    policies: [['Cowork Pilots', 'Pilot Group'], ['Internal Apps', 'Entire organization']], billing: 'Pay-as-you-go', active: 'Active', yes: 'Yes',
    apps: ['Room Booking', 'Visit Tracking', 'Equipment Requests', 'Skills Directory', 'Idea Box', 'On-call Planning', 'Vehicle Loans'], states: ['Draft', 'Published'],
    power: { canvas: ['Leave Requests', 'Equipment Inventory', 'Site Report', 'Visitor Log', 'Extinguisher Checks', 'Logbook', 'Parking Booking', 'App Trial'], model: ['Case Management', 'Project Portfolio', 'Supplier Tracking'], flows: ['Meeting Reminder', 'Attachment Archive', 'Stock Alert', 'Purchase Approval', 'Contact Copy', 'Monday Report', 'Form Records', 'New Starter', 'List Backup', 'Delivery Notice', 'Flow Trial', 'Weekly Digest', 'Planning Update', 'Acknowledgement', 'News Publishing', 'Copy of Meeting Reminder'], agentFlows: ['Ticket Opening', 'Case Lookup'], sites: ['Supplier Portal'], groups: ['Production', 'Development'] },
    unused: ['Training Follow-up', 'January Trial', 'Internal Glossary'], acronym: 'Spell out each acronym the first time it appears.',
    instructions: name => `You are the “${name}” agent.\n\nPurpose\nHelp teams with their daily requests, in plain English.\n\nSources\nAnswer only from the documents linked to the agent. Quote the title of the document you used.\n\nRules\n1. If the answer is not in the documents, say so and name the department to contact.\n2. Never give information about a person.\n3. Answer in five sentences at most, then suggest a next step.\n\nTone\nPrecise, courteous, no jargon.\n\nContact\nalix.fictional@example.test`, description: name => `Fictional agent “${name}”, for the example. Contact: alix.fictional@example.test`, uploads: 'Fictional guide.pdf;Answer templates.docx',
    files: { users: 'Users', pairs: 'Users_and_agents', apps: 'All apps.csv', directory: 'Entra users.csv', inventory: 'Inventory.csv', requests: ['PowerPlatformRequestLicensedUser', 'PowerPlatformRequestNonLicensedUser', 'PowerPlatformRequestPerFlowLicensedFlows'] }
  }
};
// Agents: creator, active people with a license, without a license, responses.
const AGENT_FIGURES = [['org', 118, 64, 2412], ['org', 86, 71, 1968], ['org', 61, 38, 871], ['ms', 74, 0, 857], ['ms', 52, 0, 664], ['org', 34, 0, 743], ['org', 19, 27, 422], ['org', 28, 11, 396], ['org', 22, 0, 351], ['org', 17, 0, 288], ['org', 15, 6, 204], ['org', 12, 0, 197], ['ms', 21, 0, 143], ['org', 9, 5, 126], ['me', 4, 0, 118], ['me', 3, 0, 61], ['me', 1, 0, 89], ['me', 1, 0, 74], ['me', 2, 0, 58], ['me', 1, 0, 47], ['me', 1, 0, 39], ['me', 1, 0, 33], ['me', 1, 0, 28], ['me', 1, 0, 21], ['me', 2, 0, 19], ['me', 1, 0, 14], ['me', 1, 0, 12], ['me', 1, 0, 9], ['me', 1, 0, 6], ['me', 1, 0, 4], ['me', 1, 0, 3], ['me', 1, 0, 1]];

function generate(language) {
  const T = TEXTS[language], french = language === 'fr';
  const folder = new URL(`./csv/${language}/`, import.meta.url);
  fs.rmSync(folder, { recursive: true, force: true }); fs.mkdirSync(folder, { recursive: true });

  // ---------- tools
  let seed = 20261229;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647, integer = (a, b) => a + Math.floor(random() * (b - a + 1)), pick = list => list[Math.floor(random() * list.length)];
  const cell = v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v ?? '');
  const headersOf = (id, all) => schemas.find(s => s.id === id).columns.filter(c => all || !c.optional).map(c => (french && c.names_fr || c.names)[0]);
  const write = (id, name, rows, { bom = true, end = '\r\n', title, optional } = {}) => fs.writeFileSync(new URL(name, folder), (bom ? '\uFEFF' : '') + [...(title ? [[title]] : []), headersOf(id, optional), ...rows].map(r => r.map(cell).join(',')).join(end) + end);
  const wordDate = n => { const d = day(n), m = T.months[d.getUTCMonth()]; return french ? `${d.getUTCDate()} ${m} ${d.getUTCFullYear()}` : `${m} ${d.getUTCDate()}, ${d.getUTCFullYear()}`; };
  const weekdayDate = n => `${T.weekdays[day(n).getUTCDay()]}${french ? ' ' : ', '}${wordDate(n)}`;
  const decimal = n => french ? n.toFixed(2).replace('.', ',') : n.toFixed(2);
  const thousands = n => Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, french ? '\u202F' : ',');
  const money = n => french ? `${decimal(n)}\u00A0$US` : `$${decimal(n)}`;

  // ---------- 670 invented people. 250 rows in the Copilot report for 240 assigned licenses: ten former ones, as in a real export.
  const firstNames = 'Alix Camille Charlie Claude Dominique Eden Gaby Jo Lou Maxime Morgan Noa Sacha Sam Swann Andrea Ange Celeste Dany Elie Florence Jackie Kim Leslie Marie Nour Pascal Robin Stephane Yael'.split(' '), surnames = T.surnames.split(' ');
  const people = Array.from({ length: 670 }, (_, i) => { const name = `${firstNames[i % 30]} ${surnames[Math.floor(i / 30)]}`; return { name, address: `${name.toLowerCase().replace(' ', '.')}@${i % 5 === 3 ? T.subsidiary : T.domain}`, id: guid(name) }; });
  const licensed = people.slice(0, 250), others = people.slice(250);

  // ---------- usage reports
  const appShares = [.93, .34, .81, .46, .38, .29, .67, .06, .17, .55, .12];
  write('copilot-users', 'FastCopilotActivityUserDetail12_29_2026 9_05_11 AM.csv', licensed.map((p, i) => {
    const active = i < 205, former = !active && i < 236;
    const days = active ? Math.max(1, Math.min(20, Math.round(21 * random() ** .75))) : 0, prompts = days * integer(3, 14), work = Math.round(prompts * (.6 + random() * .3));
    return [iso(2), p.address, p.name, active ? iso(integer(2, 9)) : former ? iso(integer(40, 120)) : '', 28, prompts, work, prompts - work, days, ...appShares.map(share => active && random() < share ? iso(integer(2, 26)) : former && random() < .3 ? iso(integer(40, 150)) : '')];
  }));
  write('chat-users', 'FastCopilotChatActivityUserDetail12_29_2026 9_06_40 AM.csv', others.slice(0, 372).map(p => {
    const days = Math.max(1, Math.round(19 * random() ** 2.1));
    return [iso(2), p.id, p.address, p.name, 28, days * integer(1, 7), days, iso(integer(2, 12)), ...[.8, .2, .15, .1, .02, .3, .4, .35, .2].map(share => random() < share ? iso(integer(2, 26)) : '')];
  }));
  write('search-users', 'UserSearchData.csv', licensed.slice(0, 88).map(p => { const n = integer(1, 25); return [p.address, p.name, integer(1, 30), weekdayDate(n)]; }), { end: '\n' });

  // ---------- agents
  const spread = (total, n) => { const w = Array.from({ length: n }, () => random() + .05), s = w.reduce((a, b) => a + b), r = w.map(x => Math.max(1, Math.floor(x / s * total))); r[0] += total - r.reduce((a, b) => a + b); return r; };
  write('agents-agents', 'DeclarativeAgents_Agents_30_2026-12-29T09-10-02.csv', AGENT_FIGURES.map(([creator, a, b, responses], i) => ['T_' + guid(T.agents[i]), T.agents[i], T.creators[creator], a, b, responses, wordDate(i % 9 + (i > 9 ? 12 : 0))]));
  const agentUsers = [...licensed.slice(0, 164), ...others.slice(0, 97)];
  write('agents-users', `DeclarativeAgents_${T.files.users}_30_2026-12-29T09-10-31.csv`, spread(AGENT_FIGURES.reduce((s, x) => s + x[3], 0), agentUsers.length).map((n, i) => [agentUsers[i].address, agentUsers[i].name, 1 + Math.floor(5 * random() ** 2), n, wordDate(integer(0, 28))]));
  write('agents-pairs', `DeclarativeAgents_${T.files.pairs}_30_2026-12-29T09-11-04.csv`, Array.from({ length: 4 }, () => Array(6).fill("'-")));
  // Reproduced trap: up to the 12th of the month, day and month are swapped and the format changes.
  const registryDate = n => {
    const x = day(n), d = x.getUTCDate(), m = x.getUTCMonth() + 1, y = x.getUTCFullYear();
    return d > 12 ? `${two(d)}/${two(m)}/${y} ${two(integer(7, 19))}:${two(integer(0, 59))}:${two(integer(0, 59))}` : `${y}-${two(d)}-${two(m)}`;
  };
  write('registry-users', 'active_users_2026-12-29_091210.csv', [...agentUsers, ...licensed.slice(164, 198)].map(p => [longCode(p.address), integer(1, 7), integer(1, 48), registryDate(integer(0, 28))]));

  // ---------- Cowork and Cost Management
  const pilots = licensed.slice(0, 38);
  write('cowork-users', 'CoworkUserDetails.csv', pilots.map((p, i) => { const scheduled = i % 3 ? 0 : integer(4, 20), started = integer(1, 16); return [p.address, p.name, scheduled + started, scheduled, started, integer(1, 12), `${iso(integer(1, 14))}T${two(integer(7, 19))}:12:41.0831200Z`]; }));
  const sessions = [];
  pilots.forEach((p, i) => {
    for (let k = 0; k < integer(1, 7); k++) sessions.push([iso(integer(1, 28)), guid('s' + i + k), p, pick(['claude-opus-5-6', 'claude-sonnet-5-6']), +(random() ** 2 * 14 + .4).toFixed(2)]);
    if (i % 3 === 0) for (const n of [1, 8, 15, 22]) sessions.push([iso(n), guid('plan' + i), p, 'claude-sonnet-5-6', +(random() + .2).toFixed(2)]);
  });
  sessions.sort((a, b) => a[0] < b[0] ? -1 : 1);
  write('costs-sessions', 'M365AIConsumptionBySession.csv', sessions.map(([d, session, p, model, cost]) => [d, session, p.id, p.name, p.address, 'Anthropic', model, 'Copilot Cowork', cost]), { bom: false, end: '\n' });
  const perPerson = pilots.map(p => { const own = sessions.filter(s => s[2] === p); return { p, credits: +(own.reduce((a, s) => a + s[4], 0) * 100).toFixed(2), count: new Set(own.map(s => s[1])).size, last: own.at(-1)[0] }; }), total = perPerson.reduce((a, x) => a + x.credits, 0), hosting = 3486.3;
  write('costs-users', 'neptuneconsumptionusers_29_12_2026 09_14_22.csv', perPerson.map(x => [x.p.name, x.p.address, 10000, decimal(x.credits), x.p.id, T.yes, `${x.last}T16:20:05`, x.count, decimal(x.credits / 100)]));
  write('costs-services', 'M365AIConsumptionByResource.csv', [['Copilot Cowork', 38, new Set(sessions.map(s => s[1])).size, total.toFixed(2), (total / 100).toFixed(2), 'USD', '2026-12-28T17:41:09.220'], ['Copilot Managed Runtime', 57, 1304, hosting.toFixed(2), '34.86', 'USD', '2026-12-28T15:02:44.100']], { bom: false, end: '\n' });
  const limit = n => `\u200E${thousands(n)}\u200E ${french ? 'crédits' : 'credits'}`, share = n => `${n}${french ? '\u00A0' : ''}%`;
  write('costs-policies', 'spending-policies-2026-12-29.csv', [[...T.policies[0], 38, thousands(total), money(total / 100), limit(100000), share(Math.round(total / 1000)), T.billing, T.active], [...T.policies[1], 57, thousands(hosting), money(34.86), limit(10000), share(35), T.billing, T.active]], { end: '\n' });

  // ---------- Power Platform
  const [prod, hr, business, fallback, dev] = T.environments.map((name, i) => ({ name, id: guid(['prod', 'rh', 'metier', 'defaut', 'dev'][i]) })), environments = [prod, hr, business, fallback, dev];
  const [hrAgent, itAgent, expenses, , , contracts, welcome, , , , , tenders] = T.agents, [invoices, mails, reminders, documents, tickets] = T.flows;
  const studio = 'Copilot Studio', automate = 'Power Automate', chat = 'M365 Copilot', answer = 'Generative answer', action = 'Agent action', tools = 'Text and generative AI tools';
  const items = [ // name, product, feature, billed, non-billed, channel, scenario, environment
    [hrAgent, studio, answer, 1184, 7021, chat, '', hr], [hrAgent, studio, 'Graph grounding', 5920, 31200, chat, '', hr], [hrAgent, studio, answer, 2140, 0, 'Teams', '', hr],
    [itAgent, studio, action, 6335, 8600, chat, '', prod], [itAgent, studio, 'Classic answer', 412, 960, chat, '', prod], [expenses, studio, action, 2850, 400, chat, '', prod],
    [contracts, studio, `${tools} (premium)`, 4280, 0, '', '', prod], [welcome, studio, answer, 640, 1240, chat, '', hr], [tenders, studio, 'Process Agent', 1310, 220, chat, 'CopilotStudio_ProcessAgent', business],
    [invoices, automate, `${tools} (premium)`, 16420, 0, '', '', prod], [mails, automate, `${tools} (standard)`, 7912.5, 0, '', '', fallback], [reminders, studio, 'Agent flow actions', 3040.13, 0, '', '', prod],
    [documents, studio, 'Workflows', 5105, 0, 'workflow-agents', 'CopilotStudio_Workflows', business], [itAgent, studio, action, 0, 1310, 'pva-studio', '', dev], [tickets, automate, `${tools} (basic)`, 934.2, 0, '', '', dev]];
  write('pp-agents', 'EntitlementConsumptionTenantPerAgentDetailsReport_MCSMessages_30.csv', items.map(([name, product, feature, billed, nonBilled, channel, scenario, e]) => [name, guid('a' + name), product, feature, billed, nonBilled, channel, feature === 'Graph grounding' || feature === answer ? 'SharePoint' : '', { [itAgent]: 'ServiceNow', [expenses]: 'Excel Online (Business)' }[feature === action ? name : ''] || '', '', scenario, e.id, e.name]));
  const days = [];
  for (const e of environments) {
    const target = items.filter(x => x[7] === e).reduce((s, x) => s + x[3], 0);
    const weights = Array.from({ length: 30 }, (_, n) => { const w = day(n + 1).getUTCDay(); return (w === 0 || w === 6 ? .25 : 1) * (.6 + random() * .8) * (e === prod && n < 9 ? 1.9 : 1); }), all = weights.reduce((a, b) => a + b);
    weights.forEach((x, n) => {
      const quantity = +(target * x / all).toFixed(2), d = day(n + 1);
      if (quantity) days.push(['', '', e.id, e.name, 'MCSMessages', e === prod ? 36000 : 0, e === prod ? quantity : 0, e === prod ? 0 : quantity, `${d.getUTCMonth() + 1}/${d.getUTCDate()}/${d.getUTCFullYear()} 12:00:00 AM`]);
    });
  }
  write('pp-environments', 'EntitlementConsumptionTenantDetailsReport_MCSMessages_30.csv', days);
  // Who used which agent. What people consume never exceeds what the agent was billed. One person out of three uses two agents.
  const left = kind => Object.fromEntries([hrAgent, itAgent, expenses, welcome, tenders].map(a => [a, items.filter(x => x[0] === a).reduce((s, x) => s + x[kind], 0)])), billable = left(3), covered = left(4);
  const take = (pool, n, other) => { const [agent] = Object.entries(pool).filter(([a]) => a !== other).sort((a, b) => b[1] - a[1])[0]; pool[agent] -= n; return agent; };
  const uses = [...others.slice(0, 74).map(p => [p, integer(20, 420), billable]), ...licensed.slice(0, 120).map(p => [p, integer(20, 380), covered])].flatMap(([p, n, pool], i) => {
    if (i % 3) return [[p, take(pool, n), n, pool]];
    const part = Math.round(n * .6), first = take(pool, part); return [[p, first, part, pool], [p, take(pool, n - part, first), n - part, pool]];
  });
  write('pp-users', 'EntitlementConsumptionTenantPerUserDetailsReport_MCSMessages_30.csv', uses.map(([p, agent, n, pool]) => [p.id, p.address, guid('a' + agent), agent, pool === billable ? n : 0, n, pool === covered ? 'True' : 'False']));
  write('apps', T.files.apps, T.apps.map((name, i) => [name, people[i].name, people[i].id, T.states[i % 3 ? 1 : 0], prod.name, prod.name, '2026-11-1' + i, people[i].name, 'Cowork', '2026-12-0' + (i + 3), people[i].name, guid(name)]));
  // One person out of 41 has no department, as in most directories.
  write('directory', T.files.directory, people.map((p, i) => [p.address, i % 41 === 7 ? '' : T.departments[(i * 7 + Math.floor(i / 9)) % 8], p.name, p.id]), { optional: true });
  // ---------- agent registry: used or not. The first agent has two entries, as Microsoft describes: published by the organization, and shared by its creator with the Bot Id.
  const billedAgents = [hrAgent, itAgent, expenses, welcome, tenders], stamp = (n, k) => `${iso(n)} ${two(7 + k % 12)}:${two(k * 7 % 60)}:00Z`;
  const entry = (name, k, more = {}) => {
    const o = { agent: name, status: 'Available', channel: k % 4 ? 'Copilot' : 'Teams;Copilot', createdOn: stamp(322 - k * 10, k), modifiedOn: stamp(Math.min(321 - k * 10, k % 6 ? 40 + k : 195 + k), k), publisher: people[k * 3].name, publisherType: 'Shared', version: `1.0.${k % 5}`, owner: people[k * 3].address, description: T.description(name), platform: 'Agent Builder in Microsoft 365 Copilot', creatorId: people[k * 3].id, titleId: 'T_' + guid(name), images: k % 3 ? '' : 'Yes', code: k % 4 ? '' : 'Yes', instructions: T.instructions(name), deployment: 'Not deployed', runtime: 0, ...more };
    return schemas.find(s => s.id === 'registry-agents').columns.filter(c => !c.optional).map(c => o[c.id] ?? '');
  };
  const studioEntry = name => ({ platform: 'Copilot Studio', botId: guid('a' + name), environmentId: items.find(x => x[0] === name)[7].id, readsItems: 'Yes', actions: name === itAgent ? 'Yes' : '', actionList: name === itAgent ? JSON.stringify([{ name: 'ServiceNow', description: '' }]) : '', sharedUsers: 4, sharedGroups: 2 }), published = { publisherType: 'LOB', platform: '', owner: '', publisher: T.domain, instructions: '', deployment: '' };
  write('registry-agents', 'Agents_2026-12-29_09_13_20.csv', [
    ...AGENT_FIGURES.map(([creator], i) => {
      const name = T.agents[i];
      if (creator === 'ms') return entry(name, i, { publisherType: 'FirstParty', publisher: 'Microsoft Corporation', owner: '', creatorId: '', platform: '', deployment: '', instructions: i % 2 ? "$[file('instructions.txt')]" : '' });
      if (i && billedAgents.includes(name)) return entry(name, i, studioEntry(name));
      return entry(name, i, creator === 'org' ? published : i === 19 ? { platform: 'SharePoint' } : i === 24 ? { platform: 'Microsoft Foundry', instructions: '' } : i === 20 ? { hasFiles: 'Yes', uploadedFiles: T.uploads, sharedUsers: 6 } : {});
    }),
    entry(hrAgent, 0, { ...studioEntry(hrAgent), titleId: 'T_' + guid('shared' + hrAgent) }), ...T.unused.map((name, i) => entry(name, 8 + i, { status: ['Draft', 'Not available', 'Available'][i], channel: i ? 'Copilot' : '', ...(i === 2 && { instructions: `${T.instructions(name)}\n${T.acronym}` }) })),
    // From the store: names and publishers are invented.
    ...[['Planiscope', 'Planiscope SAS'], ['Planiscope Reports', 'Planiscope SAS'], ['Notula', 'Notula Software'], ['Fretoria', 'Fretoria Ltd'], ['Quizzarium', 'Quizzarium GmbH'], ['Contractelle', 'Contractelle']].map(([name, publisher], i) => entry(name, 12 + i, { publisherType: 'ThirdParty', publisher, owner: '', creatorId: '', platform: '', deployment: '', instructions: '', actions: 'Yes', status: i === 2 ? 'Available' : i === 4 ? 'Not activated' : 'Not available', channel: 'Teams;Outlook;Copilot' }))]);

  // ---------- Power Platform: inventory, storage and requests. Written last, so that the numbers above stay the same. In French, the inventory is translated, headers, values and dates. The storage and the requests keep their English headers.
  const P = T.power, shortDate = n => { const d = two(day(n).getUTCDate()), m = two(day(n).getUTCMonth() + 1); return `${french ? `${d}/${m}` : `${m}/${d}`}/${String(day(n).getUTCFullYear()).slice(2)}`; }, said = v => french && P.values[v] || v, usDay = n => `${day(n).getUTCMonth() + 1}/${day(n).getUTCDate()}/${day(n).getUTCFullYear()} 12:00:00 AM`;
  const about = new Map([[prod, ['Production', 'Yes', 0]], [hr, ['Production', 'Yes', 0]], [business, ['Sandbox', 'Yes', 1]], [fallback, ['Default', 'No', -1]], [dev, ['Developer', 'No', -1]]]), makers = people.slice(3, 40), kits = [['SharePoint', 'Office 365 Outlook'], ['Office 365 Outlook'], ['Microsoft Teams', 'SharePoint'], ['Microsoft Forms', 'Excel Online (Business)', 'Office 365 Outlook'], ['Microsoft Dataverse'], ['SharePoint', 'Office 365 Users', 'Standard approvals'], ['HTTP']];
  // Reproduced traps: the case of the environment ID changes, model-driven apps have no owner, agents have no date of change.
  const element = (name, type, e, { status = 'Available', id = guid(type + name), connectors = [], created = random() < .12 ? integer(3, 28) : integer(31, 420) } = {}) => {
    const [kind, managed, group] = about.get(e), maker = pick(makers).name, model = type === 'Model-driven app', agent = type === 'Agent';
    return [name, said(type), id, said(status), model ? '-' : maker, agent ? '-' : shortDate(Math.max(1, Math.round(created * random()))), agent ? '-' : maker, shortDate(created), maker, connectors.join(', ') || '-', e.name, agent && e === fallback ? e.id.toUpperCase() : e.id, said(kind), 'France', said(managed), group < 0 ? '-' : P.groups[group], group < 0 ? '-' : guid('group' + group)];
  };
  const home = i => [fallback, fallback, prod, fallback, business, dev, hr][i % 7], flowRows = P.flows.map((name, i) => element(name, 'Cloud flow', home(i), { status: i % 8 === 5 ? 'Suspended' : i % 8 === 2 ? 'Deactivated' : 'Activated', connectors: kits[i % 7] }));
  const inventory = [...billedAgents.map(name => element(name, 'Agent', items.find(x => x[0] === name)[7], { id: guid('a' + name), connectors: name === itAgent ? ['ServiceNow'] : name === expenses ? ['Excel Online (Business)'] : [] })), ...T.unused.map((name, i) => element(name, 'Agent', [fallback, fallback, dev][i])), ...T.flows.slice(0, 3).map((name, i) => element(name, 'Cloud flow', [prod, fallback, prod][i], { id: guid('a' + name), status: 'Activated', connectors: kits[i] })),
    ...flowRows, ...P.agentFlows.map(name => element(name, 'Agent flow', prod, { status: 'Activated', connectors: ['Microsoft Dataverse'] })), ...P.canvas.map((name, i) => element(name, 'Canvas app', home(i + 1), { connectors: kits[(i * 2) % 6] })), ...P.model.map((name, i) => element(name, 'Model-driven app', [prod, prod, business][i])), ...P.sites.map(name => element(name, 'Power Pages site', prod))];
  write('pp-inventory', T.files.inventory, inventory, { bom: false, end: '\n' });
  // Megabytes held each day. The export stops one day earlier for one environment.
  const held = [[prod, 14200, 38600, 1240], [hr, 5300, 9200, 410], [business, 2900, 4100, 160], [fallback, 0, 0, 0], [dev, 0, 0, 0]];
  write('pp-storage', 'EntitlementConsumptionTenantDetailsReport_Database_File_Log_30.csv', held.flatMap(([e, ...sizes]) => Array.from({ length: 30 }, (_, i) => 30 - i).filter(n => n > 1 || e !== business).flatMap(n => ['Database', 'File', 'Log'].map((type, k) => ['', '', e.id, e.name, type, 0, +(sizes[k] * (1 - n * .004)).toFixed(2), 0, usDay(n)]))));
  // One row per license: the same requests twice for one person out of three.
  const tenant = guid('organization'), span = '2026_11_29_2026_12_28', callers = makers.slice(0, 14);
  write('pp-requests-users', `${tenant}_${T.files.requests[0]}_${span}.csv`, callers.flatMap((p, i) => Array.from({ length: 30 }, (_, k) => 30 - k).filter(n => ![0, 6].includes(day(n).getUTCDay()) || i === 4).flatMap(n => { const e = home(i), count = i === 4 ? integer(4300, 5700) : integer(20, 900), row = limit => [e.id, e.name, p.id, `${iso(n)} 00:00`, limit, count]; return i % 3 ? [row(6000)] : [row(40000), row(6000)]; })));
  write('pp-requests-services', `${tenant}_${T.files.requests[1]}_${span}.csv`, flowRows.slice(0, 2).flatMap((f, i) => Array.from({ length: 30 }, (_, k) => [f[11], f[10], guid('service' + i), i ? 'System' : 'Application', 'Power Automate', f[2], `${iso(30 - k)} 00:00`, integer(300, 1900)])), { title: 'Power platform request entitlement for this tenant: 250000' });
  write('pp-requests-flows', `${tenant}_${T.files.requests[2]}_${span}.csv`, Array.from({ length: 30 }, (_, k) => [flowRows[3][11], flowRows[3][10], flowRows[3][2], `${iso(30 - k)} 00:00`, 250000, integer(2000, 9000)]));
  console.log(`${language}: ${fs.readdirSync(folder).length} fictional exports written`);
}
Object.keys(TEXTS).forEach(generate);
