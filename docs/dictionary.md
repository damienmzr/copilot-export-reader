# Dictionary of the exports

Generated from `schemas/`. Recorded in a French-language tenant on December 29, 2026. Microsoft changes these files without notice: check your own headers.

## 1. Copilot report, user details

- **Where**: Microsoft 365 admin center, Reports > Usage > Microsoft Copilot > Copilot > Usage > Export > All data
- **File**: `FastCopilotActivityUserDetail12_29_2026 11_55_25 AM.csv`
- **One row**: One row per person.
- **Who is in it**: Everyone who had a Microsoft 365 Copilot license at some point in the last 180 days, even if the license was removed or never used.
- **Period**: 7, 28, 90 or 180 days, written in the Report Period column. The window ends on the Report Refresh Date.
- **Freshness**: Usually 48 hours after the end of the day, in UTC. Microsoft checks the last three days again, so a recent number can still move.
- **Documentation**: https://learn.microsoft.com/microsoft-365/admin/activity-reports/microsoft-365-copilot-usage

| Column | French name, if different | Type | Meaning | Note |
|---|---|---|---|---|
| `Report Refresh Date` |  | date | Last day of data in the file. | This is not the download date. |
| `User Principal Name` |  | person | Sign-in name, or a 32-character code when names are hidden. |  |
| `Display Name` |  | person | Display name, or the same code when names are hidden. |  |
| `Last Activity Date` |  | date | Date of the last message sent to Copilot, all tracked apps. |  |
| `Report Period` |  | integer | Length of the window, in days. |  |
| `Prompts submitted for All Apps` |  | integer | Number of prompts sent during the period, all tracked apps. |  |
| `Prompts submitted for Copilot Chat (work)` |  | integer | Prompts sent to Copilot Chat grounded in work data. | “Edit with Word” counts here. “Edit with Excel” and “Edit with PowerPoint” do not. |
| `Prompts submitted for Copilot Chat (web)` |  | integer | Prompts sent to Copilot Chat grounded in the web. |  |
| `Active Usage Days for All Apps` |  | integer | Number of days on which the person sent at least one prompt. | Learn defines these days for Copilot Chat: someone who only uses meeting recaps can show 0. |
| `Last activity date of Copilot Chat (work) (UTC)` |  | date | Last activity in Copilot Chat (work), in UTC. |  |
| `Last activity date of Copilot Chat (web) (UTC)` |  | date | Last activity in Copilot Chat (web), in UTC. |  |
| `Last activity date of Teams Copilot (UTC)` |  | date | Last activity in Teams, in UTC. |  |
| `Last activity date of Word Copilot (UTC)` |  | date | Last activity in Word, in UTC. |  |
| `Last activity date of Excel Copilot (UTC)` |  | date | Last activity in Excel, in UTC. |  |
| `Last activity date of PowerPoint Copilot (UTC)` |  | date | Last activity in PowerPoint, in UTC. |  |
| `Last activity date of Outlook Copilot (UTC)` |  | date | Last activity in Outlook, in UTC. |  |
| `Last activity date of OneNote Copilot (UTC)` |  | date | Last activity in OneNote, in UTC. |  |
| `Last activity date of Loop Copilot (UTC)` |  | date | Last activity in Loop, in UTC. |  |
| `Last activity date of Microsoft 365 Copilot (app) (UTC)` |  | date | Last activity in the Microsoft 365 Copilot app, in UTC. |  |
| `Last activity date of Edge (UTC)` |  | date | Last activity in Edge, in UTC. |  |

**Pitfalls**

- Counting rows does not give you the number of licenses: the table keeps people whose license was removed.
- The columns are in English even when the admin center is in French.
- Last activity dates per app do not depend on the selected period: they can be older than the window.

## 2. Copilot Chat report, user details

- **Where**: Microsoft 365 admin center, Reports > Usage > Microsoft Copilot > Copilot Chat > Export > All data
- **File**: `FastCopilotChatActivityUserDetail12_29_2026 11_52_42 AM.csv`
- **One row**: One row per person.
- **Who is in it**: People without a Microsoft 365 Copilot license who used Copilot Chat at some point in the last 180 days.
- **Period**: 7, 28, 90 or 180 days, written in the Report period column.
- **Freshness**: Usually 48 hours after the end of the day, in UTC. The Report refresh date is authoritative.
- **Documentation**: https://learn.microsoft.com/microsoft-365/admin/activity-reports/microsoft-copilot-usage

| Column | French name, if different | Type | Meaning | Note |
|---|---|---|---|---|
| `Report refresh date` |  | date | Last day of data in the file. |  |
| `User guid` |  | identifier | Technical ID of the person. | Stays readable even when names are hidden: remove it before you share the file. |
| `User principal name` |  | person | Sign-in name, or a 32-character code when names are hidden. |  |
| `Display name` |  | person | Display name, or the same code. |  |
| `Report period` |  | integer | Length of the window, in days. |  |
| `Prompts submitted` |  | integer | Number of prompts sent during the period. |  |
| `Active usage days` |  | integer | Number of days with at least one prompt. |  |
| `Last activity date` |  | date | Date of the last prompt. |  |
| `Last activity date of Microsoft 365 Copilot (app) (UTC)` |  | date | Last activity in the Microsoft 365 Copilot app, in UTC. |  |
| `Last activity date of Word (UTC)` |  | date | Last activity in Word, in UTC. |  |
| `Last activity date of Excel (UTC)` |  | date | Last activity in Excel, in UTC. |  |
| `Last activity date of PowerPoint (UTC)` |  | date | Last activity in PowerPoint, in UTC. |  |
| `Last activity date of OneNote (UTC)` |  | date | Last activity in OneNote, in UTC. |  |
| `Last activity date of Edge (UTC)` |  | date | Last activity in Edge, in UTC. |  |
| `Last activity date of Teams (UTC)` |  | date | Last activity in Teams, in UTC. |  |
| `Last activity date of Outlook (UTC)` |  | date | Last activity in Outlook, in UTC. |  |
| `Last activity date of Copilot.cloud.microsoft (UTC)` |  | date | Last activity in copilot.cloud.microsoft, in UTC. |  |

**Pitfalls**

- This report and the Copilot report describe two different populations: read them side by side.
- Someone who receives a license mid-month can appear in both.
- A row does not mean an active person: the table goes back 180 days. Filter on the prompts of the period.

## 3. Copilot Search report, user details

- **Where**: Microsoft 365 admin center, Reports > Usage > Microsoft Copilot > Copilot Search > Export
- **File**: `UserSearchData.csv`
- **One row**: One row per person.
- **Who is in it**: People with a Microsoft 365 Copilot license at some point in the last 180 days.
- **Period**: 7, 30, 90 or 180 days, chosen on screen. Nothing in the file or in its name.
- **Freshness**: Less than an hour, according to Microsoft. Report in preview.
- **Documentation**: https://learn.microsoft.com/microsoft-365/admin/activity-reports/microsoft-365-copilot-search-usage

| Column | French name, if different | Type | Meaning | Note |
|---|---|---|---|---|
| `User ID` |  | person | ID of the person, or a code when names are hidden. |  |
| `Display name` |  | person | Display name, or the same code. |  |
| `Total searches` |  | integer | Number of distinct searches during the period. |  |
| `Last activity date (UTC)` |  | date | Last search. | Written in full, in the language of the admin center: “lundi 2 nov. 2026”. Excel does not read it as a date. |

**Pitfalls**

- The window shown ends on the last known activity, not today: on December 29, 2026, “last 30 days” meant 4 October to 2 November.
- The same screen showed 0 searches on the cards and 1 on the chart, for the same period.

## 4. Agents report, Agents tab

- **Where**: Microsoft 365 admin center, Reports > Usage > Microsoft Copilot > Agents > Usage details > Agents > Export
- **File**: `DeclarativeAgents_Agents_30_2026-12-29T11-54-45.csv`
- **One row**: One row per agent.
- **Who is in it**: Agents used in Copilot Chat, Word, Excel and PowerPoint. Usage in Teams or SharePoint is not included.
- **Period**: 7 or 30 days. The number of days and the export date are in the file name: do not rename it.
- **Freshness**: Less than an hour, according to Microsoft.
- **Documentation**: https://learn.microsoft.com/microsoft-365/admin/activity-reports/microsoft-365-copilot-agents-new
- **English headers**: from the documentation, never seen in a file

| Column | French name, if different | Type | Meaning | Note |
|---|---|---|---|---|
| `Agent ID` | `ID de l’agent` | identifier | Technical ID of the agent. |  |
| `Agent name` | `Nom de l’assistant` | text | Name of the agent. | The French admin center translates “agent” as “assistant” here and as “agent” elsewhere. |
| `Creator type` | `Type de créateur` | text | Agent built by Microsoft, your organization, a person or a third party. |  |
| `Active users (licensed)` | `Utilisateurs actifs (sous licence)` | integer | Active people with a Microsoft 365 Copilot license. |  |
| `Active users (unlicensed)` | `Utilisateurs actifs (sans licence)` | integer | Active people without a Microsoft 365 Copilot license. | Their usage can consume credits. |
| `Responses sent to users` | `Réponses envoyées aux utilisateurs` | integer | Responses sent by the agent during the period. |  |
| `Last activity date (UTC)` | `Date de la dernière activité (UTC)` | date | Last use. | Written “14 déc. 2026” in a French admin center. |

**Pitfalls**

- The screen shows at most 100 rows, sorted by recent activity. The export contains more: trust the file.
- Do not compare it with the agent registry, which covers every surface.
- Someone active on two agents counts once on each row: adding up active users does not give you a number of people.

## 5. Agents report, Users tab

- **Where**: Microsoft 365 admin center, Reports > Usage > Microsoft Copilot > Agents > Usage details > Users > Export
- **File**: `DeclarativeAgents_Utilisateurs_30_2026-12-29T11-54-22.csv`
- **One row**: One row per person.
- **Who is in it**: People active on at least one agent in Copilot Chat, Word, Excel or PowerPoint.
- **Period**: 7 or 30 days, written in the file name.
- **Freshness**: Less than an hour, according to Microsoft.
- **Documentation**: https://learn.microsoft.com/microsoft-365/admin/activity-reports/microsoft-365-copilot-agents-new
- **English headers**: from the documentation, never seen in a file

| Column | French name, if different | Type | Meaning | Note |
|---|---|---|---|---|
| `Username` | `Nom d’utilisateur` | person | Sign-in name, or a code when names are hidden. |  |
| `Display name` | `Nom complet` | person | Display name, or the same code. |  |
| `Number of agents used` | `Nombre d’agents utilisés` | integer | Number of different agents used during the period. |  |
| `Agent responses received` | `Agent de réponses reçues` | integer | Number of responses received from agents. |  |
| `Last activity date (UTC)` | `Date de la dernière activité (UTC)` | date | Last use of an agent. |  |

**Pitfalls**

- The screen shows at most 100 rows. The export contains more.
- “Agent de réponses reçues” is a bad French translation: the column holds the number of responses received from agents.

## 6. Agents report, Users and agents tab

- **Where**: Microsoft 365 admin center, Reports > Usage > Microsoft Copilot > Agents > Usage details > Users and agents > Export
- **File**: `DeclarativeAgents_Utilisateurs_et_agents_30_2026-12-29T11-54-56.csv`
- **One row**: One row per agent and person.
- **Who is in it**: The same people and the same agents as the other two tabs.
- **Period**: 7 or 30 days, written in the file name.
- **Freshness**: Less than an hour, according to Microsoft.
- **Documentation**: https://learn.microsoft.com/microsoft-365/admin/activity-reports/microsoft-365-copilot-agents-new
- **English headers**: from the documentation, never seen in a file

| Column | French name, if different | Type | Meaning | Note |
|---|---|---|---|---|
| `Agent ID` | `ID de l’agent` | identifier | Technical ID of the agent. |  |
| `Agent name` | `Nom de l’assistant` | text | Name of the agent. |  |
| `Creator type` | `Type de créateur` | text | Who built the agent. |  |
| `Username` | `Nom d’utilisateur` | person | Sign-in name, or a code when names are hidden. |  |
| `Responses sent to users` | `Réponses envoyées aux utilisateurs` | integer | Responses sent by this agent to this person. |  |
| `Last activity date (UTC)` | `Date de la dernière activité (UTC)` | date | Last use of this agent by this person. |  |

**Pitfalls**

- On every attempt, the screen and the file contained only dashes, with names hidden or visible. Use the other two tabs.
- The screen shows at most 100 rows. The export contains more.

## 7. Agent registry, active users

- **Where**: Microsoft 365 admin center, Agents > All agents > Registry > Export > Users actively using agents
- **File**: `active_users_2026-12-29_120544.csv`
- **One row**: One row per person.
- **Who is in it**: People who used an agent on any surface where it is deployed: Copilot, Teams, Outlook, SharePoint, Microsoft 365 apps, local agents included.
- **Period**: Always the last 30 days. The export date is in the file name.
- **Freshness**: Not specified by Microsoft.
- **Documentation**: https://learn.microsoft.com/microsoft-agent-365/admin/agent-registry-overview

| Column | French name, if different | Type | Meaning | Note |
|---|---|---|---|---|
| `User Principal Name` |  | person | Sign-in name, or a long code when names are hidden. |  |
| `Total Agents Used` |  | integer | Number of different agents used. |  |
| `Total Sessions` |  | integer | Number of conversations. A session closes after 30 minutes without activity. |  |
| `Last Activity Date` |  | date | Last use of an agent. | Day and month are swapped when the day is 12 or less. The reader fixes the date when it falls outside the 30 days, and flags the ones it cannot settle. |

**Pitfalls**

- Two date formats in the same column. Seen on a French tenant: “2026-02-12” meant 2 December 2026.
- Microsoft asks you not to compare these numbers with the Agents report.
- Hidden names get a different code here than in the usage reports: people cannot be matched.

## 8. Cowork, user details

- **Where**: Microsoft 365 admin center, Copilot > Cowork > Usage > Export
- **File**: `CoworkUserDetails.csv`
- **One row**: One row per person.
- **Who is in it**: People who started at least one Cowork task.
- **Period**: 28 days on screen. Nothing in the file or in its name: write down the export date.
- **Freshness**: The day before, on December 29, 2026.
- **Documentation**: https://learn.microsoft.com/microsoft-365/admin/activity-reports/cowork-usage-report

| Column | French name, if different | Type | Meaning | Note |
|---|---|---|---|---|
| `UserPrincipalName` |  | person | Sign-in name, or a code when names are hidden. |  |
| `DisplayName` |  | person | Display name, or the same code. |  |
| `TotalTasks` |  | integer | Total number of tasks. |  |
| `ScheduledTasks` |  | integer | Tasks started by a schedule. | They consume credits without any action from the person. |
| `UserInitiatedTasks` |  | integer | Tasks started by the person. |  |
| `ActiveDays` |  | integer | Days with at least one task. |  |
| `LastActivityDate` |  | date | Last activity, in UTC, down to fractions of a second. |  |

**Pitfalls**

- A task is not a session: over similar periods, Cost Management counted 3 sessions and Cowork 6 tasks.
- This file contains no credits.
- According to Microsoft, the table can go back to 1 April 2026: check the last activity date of each row.

## 9. Cost Management, agents and services

- **Where**: Microsoft 365 admin center, Copilot > Cost Management > Consumption > Agents and services > Export
- **File**: `M365AIConsumptionByResource.csv`
- **One row**: One row per service or agent billed by usage.
- **Who is in it**: Services managed in Cost Management: Cowork, app hosting (Copilot Managed Runtime), attached agents.
- **Period**: Month to date by default, adjustable on screen. Nothing in the file.
- **Freshness**: Every 2 hours for the Consumption tab. The export is a snapshot.
- **Documentation**: https://learn.microsoft.com/copilot/implement/usage-based-billing-copilot-credits-monitor-spending

| Column | French name, if different | Type | Meaning | Note |
|---|---|---|---|---|
| `Service or agent` |  | text | Name of the service or agent. |  |
| `Active users` |  | integer | People who consumed credits. |  |
| `Session count` |  | integer | Number of sessions. |  |
| `Total credits used` |  | number | Copilot Credits consumed, with decimals. | The screen rounds them. |
| `Spend` |  | number | Estimated cost. |  |
| `Currency` |  | text | Currency of the cost. | The only export that gives it. |
| `Last activity date` |  | date | Last consumption, in UTC. |  |

**Pitfalls**

- The export is prepared in the background: go back to the tab and select “Download” in the banner.
- It ignores the filters and the search of the table: only the dates matter.
- The cost is an estimate. Your Microsoft invoices are authoritative.
- The cost covers prepaid and pay-as-you-go usage, so it can differ from the invoice.

## 10. Cost Management, models (session details)

- **Where**: Microsoft 365 admin center, Copilot > Cost Management > Consumption > Models > Export
- **File**: `M365AIConsumptionBySession.csv`
- **One row**: One row per session and per day.
- **Who is in it**: Sessions of the services managed in Cost Management.
- **Period**: Month to date by default. UTC dates, both ends included. The file only contains days with consumption.
- **Freshness**: Every 2 hours for the Consumption tab.
- **Documentation**: https://learn.microsoft.com/copilot/implement/usage-based-billing-copilot-credits-monitor-spending

| Column | French name, if different | Type | Meaning | Note |
|---|---|---|---|---|
| `Date` |  | date | Day of consumption, in UTC. |  |
| `Session ID` |  | identifier | ID of the session. |  |
| `User ID` |  | identifier | Technical ID of the person. |  |
| `Display Name` |  | person | Display name. |  |
| `User Principal Name` |  | person | Sign-in name, in clear text. |  |
| `Primary Model Provider` |  | text | Publisher of the primary model. |  |
| `Primary Model Name` |  | text | Primary model of the session. | Other models may have been used in the same session. |
| `AI Service` |  | text | Service that consumed. |  |
| `Spend` |  | number | Estimated cost of the row. |  |

**Pitfalls**

- A scheduled task keeps the same session ID and comes back on every date: count distinct IDs, not rows.
- Amounts in money, with no credits or currency column.
- On one tenant, the sum of the rows did not match the cost shown on screen for the same period.
- Names and addresses in clear text, even when the usage reports hide them.

## 11. Cost Management, users

- **Where**: Microsoft 365 admin center, Copilot > Cost Management > Consumption > Users and groups > Export
- **File**: `neptuneconsumptionusers_29_12_2026 12_01_17.csv`
- **One row**: One row per person.
- **Who is in it**: People who consumed credits in the Cost Management services.
- **Period**: Month to date by default. The export date is in the file name.
- **Freshness**: Every 2 hours for the Consumption tab.
- **Documentation**: https://learn.microsoft.com/copilot/implement/usage-based-billing-copilot-credits-monitor-spending

| Column | French name, if different | Type | Meaning | Note |
|---|---|---|---|---|
| `Display Name` | `Nom d’affichage` | person | Display name. |  |
| `User Principal Name` | `Nom d’utilisateur principal` | person | Sign-in name, in clear text. |  |
| `Monthly credit limit` | `Limite de crédit mensuelle` | number | Monthly limit of the person, in credits. | The screen shows it in dollars. |
| `Monthly credits used` | `Crédits mensuels consommés` | number | Credits consumed since the start of the month. |  |
| `User ID` | `ID utilisateur` | identifier | Technical ID of the person. |  |
| `Microsoft 365 Copilot license` | `Microsoft 365 Copilot licence` | yes or no | The person has a Microsoft 365 Copilot license. |  |
| `Agents and Services` |  | text | Services and agents used. | Missing from the French version. |
| `Last activity date` | `Date de la dernière activité` | date | Last consumption. |  |
| `Session Count` | `Nombre de sessions` | integer | Number of sessions. |  |
| `% Used` | `% utilisé` | number | Share of the monthly limit consumed, in percent. |  |

**Pitfalls**

- The columns change with the language of the admin center, and the French version lacks the “Agents and Services” column.
- Decimal comma in the French version: “4,20”.
- Names and addresses in clear text, even when the usage reports hide them.
- Microsoft states that this data is not meant to evaluate a person.
- The total per group and the total per person can differ: someone can belong to several groups and policies.

## 12. Cost Management, spending policies

- **Where**: Microsoft 365 admin center, Copilot > Cost Management > Consumption > Policies > Export
- **File**: `spending-policies-2026-12-29.csv`
- **One row**: One row per spending policy.
- **Who is in it**: The policies of Cost Management.
- **Period**: Month to date. The export date is in the file name.
- **Freshness**: Every 2 hours for the Consumption tab.
- **Documentation**: https://learn.microsoft.com/copilot/implement/usage-based-billing-copilot-credits-monitor-spending
- **English headers**: from the documentation, never seen in a file

| Column | French name, if different | Type | Meaning | Note |
|---|---|---|---|---|
| `Policy` | `Stratégie de dépense` | text | Name of the policy. |  |
| `Scope` | `S’applique à` | text | People, groups or resources covered. |  |
| `Active users` | `Utilisateurs actifs` | integer | People who consumed. |  |
| `Credits used` | `Crédits utilisés` | number | Credits consumed under this policy. |  |
| `Cost` | `Coût` | number | Estimated cost, with its currency in the cell. |  |
| `Spending limit` | `Limite mensuelle de la politique` | number | Monthly limit, in credits. |  |
| `Limit utilization` | `Taux d’utilisation du crédit` | number | Share of the limit consumed, in percent. |  |
| `Billing method` | `Méthode de facturation` | text | Prepaid credits or pay-as-you-go. |  |
| `Policy status` | `Statut de la stratégie` | text | Status of the policy. |  |

**Pitfalls**

- Numbers are formatted text: non-breaking thousands separators, “$US”, “crédits”, invisible marks around the digits. Excel reads them as text.

## 13. Copilot Studio credits, per environment and day

- **Where**: Power Platform admin center, Licensing > Copilot Studio > Download report > Environment Consumption Summary
- **File**: `EntitlementConsumptionTenantDetailsReport_MCSMessages_30.csv`
- **One row**: One row per environment and day of consumption.
- **Who is in it**: Every Power Platform environment that consumed credits.
- **Period**: 30, 60, 90 or 180 days. The number is at the end of the file name. Every row has a date.
- **Freshness**: The file stays one day in the download pane. On December 29, 2026, the screen showed a prepaid capacity last updated on 17 December.
- **Documentation**: https://learn.microsoft.com/power-platform/admin/manage-copilot-studio-copilot-credits-capacity

| Column | French name, if different | Type | Meaning | Note |
|---|---|---|---|---|
| `BillingPlan Id` |  | identifier | ID of the Azure billing plan. |  |
| `BillingPlan Name` |  | text | Name of the billing plan. |  |
| `Environment Id` |  | identifier | ID of the environment. |  |
| `Environment Name` |  | text | Name of the environment. |  |
| `Capacity Type` |  | text | Capacity type. MCSMessages means Copilot Credits. | Old technical name, from the days of “messages”. |
| `Entitled Quantity` |  | number | Prepaid credits allocated to the environment. |  |
| `Prepaid Consumed Quantity` |  | number | Credits consumed from the prepaid capacity. |  |
| `Pay as you go Consumed Quantity` |  | number | Credits consumed as pay-as-you-go, billed by Azure. |  |
| `Usage Date` |  | date, month first | Day of consumption. |  |

**Pitfalls**

- US date format, month first: “12/17/2026 12:00:00 AM”. A French Excel misreads or swaps days below 13.
- The only one of the three Power Platform exports with dates: this is the one that allows a trend line.

## 14. Copilot Studio credits, per agent and feature

- **Where**: Power Platform admin center, Licensing > Copilot Studio > Download report > Agent-Level Credit Consumption
- **File**: `EntitlementConsumptionTenantPerAgentDetailsReport_MCSMessages_30.csv`
- **One row**: One row per agent, automation, feature and channel.
- **Who is in it**: Copilot Studio agents, agent flows, workflows and AI tools called from Power Automate.
- **Period**: 30, 60, 90 or 180 days, at the end of the file name. No date in the content: write down the export day.
- **Freshness**: Not specified for this file.
- **Documentation**: https://learn.microsoft.com/power-platform/admin/manage-copilot-studio-copilot-credits-capacity

| Column | French name, if different | Type | Meaning | Note |
|---|---|---|---|---|
| `Agent Name` |  | text | Name of the agent, flow or workflow. |  |
| `Agent Id` |  | identifier | Technical ID. |  |
| `Product` |  | text | Copilot Studio or Power Automate. |  |
| `AI Feature/Billable Feature` |  | text | Billed feature: classic answer, generative answer, agent action, agent flow actions, workflows, basic, standard or premium AI tools. |  |
| `Billed credit` |  | number | Billed credits. |  |
| `Non-billed credit` |  | number | Credits measured and not billed, for example usage covered by a license. |  |
| `Channel` |  | text | Where the agent replied: Teams, M365 Copilot, Autonomous. | Also seen: pva-studio and pva-eval-generation, which by their names mean tests and evaluations in the studio. |
| `Knowledge Sources` |  | text | Knowledge sources used. |  |
| `Tool Used` |  | text | Tool called. |  |
| `LLM Model` |  | text | Language model. |  |
| `Scenario Name` |  | text | Technical scenario, often empty. |  |
| `Environment Id` |  | identifier | ID of the environment. |  |
| `Environment Name` |  | text | Name of the environment. |  |

**Pitfalls**

- This is the file that separates agents from automations: read Product and AI Feature together.
- An agent takes several rows: one per feature and channel.
- Non-billed credits are informative, not a future invoice.
- The “Process Agent” feature means agents powered by the Microsoft Copilot harness.
- The report does not give the detail per conversation, the number of tokens, or why a row is not billed.

## 15. Copilot Studio credits, per person and agent

- **Where**: Power Platform admin center, Licensing > Copilot Studio > Download report > User-Level Credit Consumption
- **File**: `EntitlementConsumptionTenantPerUserDetailsReport_MCSMessages_30.csv`
- **One row**: One row per person and agent.
- **Who is in it**: People who used a Copilot Studio agent.
- **Period**: 30, 60, 90 or 180 days, at the end of the file name. No date in the content.
- **Freshness**: Not specified for this file.
- **Documentation**: https://learn.microsoft.com/power-platform/admin/manage-copilot-studio-copilot-credits-capacity

| Column | French name, if different | Type | Meaning | Note |
|---|---|---|---|---|
| `User Id` |  | identifier | Technical ID of the person. |  |
| `User Email` |  | person | Address of the person, in clear text. |  |
| `Agent Id` |  | identifier | ID of the agent. |  |
| `Agent Name` |  | text | Name of the agent. |  |
| `Billable credit used` |  | number | Billable credits. |  |
| `Credits used` |  | number | Credits measured, billable or not. |  |
| `M365 Copilot Licensed` |  | yes or no | The person has a Microsoft 365 Copilot license. |  |

**Pitfalls**

- Microsoft describes this report as limited to the Standard harness. Real exports also list agents of the Copilot harness, with the “Process Agent” feature in the per-agent report.
- Addresses in clear text, even when the Microsoft 365 reports hide names.
- Credits are charged to the environment, not to the person: this file shows who used, not who pays.
- The ID 00000000-0000-0000-0000-000000000000, without a name, groups the sessions where the person was not signed in.

## 16. Apps, full list

- **Where**: Microsoft 365 admin center, Apps > All apps > Export
- **File**: `Toutes les applications.csv`
- **One row**: One row per app.
- **Who is in it**: Apps managed in the admin center.
- **Period**: Not applicable: this is an inventory, not consumption.
- **Freshness**: Not specified.
- **Documentation**: https://learn.microsoft.com/copilot/managed-runtime/admin/apps/licensing-credits
- **English headers**: from the documentation, never seen in a file

| Column | French name, if different | Type | Meaning | Note |
|---|---|---|---|---|
| `Name` | `Nom` | text | Name of the app. |  |
| `Owner` | `Propriétaire` | person | Owner. |  |
| `Owner ID` | `ID du propriétaire` | identifier | ID of the owner. |  |
| `Status` | `État` | text | Status of the app. |  |
| `Location` | `Emplacement` | text | Environment or location. |  |
| `Environment group` | `Groupe d’environnement` | text | Group of environments. |  |
| `Created on` | `Créé le` | date | Creation date. |  |
| `Created by` | `Créée par` | person | Person who created it. |  |
| `Created in` | `Créée dans` | text | Tool used to create it. |  |
| `Last modified on` | `Date de la dernière modification` | date | Last change. |  |
| `Last modified by` | `Dernière modification par` | person | Person who changed it. |  |
| `App ID` | `ID d’application` | identifier | ID of the app. |  |

**Pitfalls**

- I only opened files without any app: the headers were recorded, the meaning of the columns is inferred from their names.
- No credits in this file. App hosting is reported in Cost Management, service Copilot Managed Runtime.

## 17. Agent registry, list of agents

- **Where**: Microsoft 365 admin center, Agents > All agents > Registry > Export > A list of agents
- **File**: `Agents_2026-12-29_09_13_20.csv`
- **One row**: One row per entry in the registry.
- **Who is in it**: Every agent available in your organization, used or not.
- **Period**: None: this is an inventory. The export date is in the file name.
- **Freshness**: Not specified by Microsoft.
- **Documentation**: https://learn.microsoft.com/microsoft-agent-365/admin/agent-registry-overview

| Column | French name, if different | Type | Meaning | Note |
|---|---|---|---|---|
| `Name` |  | text | Name of the agent. |  |
| `Status` |  | text | Status in the registry: Available, Not available, Draft or Not activated. |  |
| `Channel` |  | text | Where the agent can be used: Copilot, Teams, Outlook, Office. Several values are separated by a semicolon. |  |
| `Date created` |  | date | Creation date. |  |
| `Last Modified` |  | date | Last change. |  |
| `Publisher` |  | person | Who publishes the agent. For a shared agent, the name of its creator. |  |
| `Publisher Type` |  | text | Who owns and distributes the agent: FirstParty (Microsoft), ThirdParty (partner), LOB (published by your organization), Shared (shared by its creator). |  |
| `Version` |  | text | Version of the agent. |  |
| `Owner` |  | person | Sign-in name of the owner. Empty for agents from Microsoft and partners, and for agents without an owner. |  |
| `Description` |  | text | Description written by the creator. |  |
| `Platform` |  | text | Tool used to create the agent: Agent Builder in Microsoft 365 Copilot, Copilot Studio, SharePoint, Microsoft Foundry. Empty for agents from Microsoft, from partners or published by the organization. |  |
| `Creator Id` |  | identifier | Technical ID of the creator. |  |
| `Environment Id` |  | identifier | Power Platform environment. |  |
| `Bot Id` |  | identifier | ID of a Copilot Studio agent. The same as Agent Id in the Power Platform credit reports. |  |
| `Foundry resource Id` |  | identifier | Azure resource of the agent. | Missing from older exports. |
| `Custom actions` |  | yes or no | Yes when the agent has actions. |  |
| `Custom action list` |  | text | Actions, as a JSON list with name and description. |  |
| `Title ID` |  | identifier | ID of the agent in Microsoft 365. The same as Agent ID in the Agents report. |  |
| `Entra agent ID` |  | identifier | Identity of the agent in Microsoft Entra. | Missing from older exports. |
| `Sensitivity` |  | text | Sensitivity label. |  |
| `Can read OneDrive and Sharepoint items` |  | yes or no | Yes when files or sites are among its knowledge sources. |  |
| `OneDrive and Sharepoint items` |  | text | Addresses or IDs of these files and sites. |  |
| `Can read OneDrive files` |  | yes or no | Inferred from its name. |  |
| `OneDrive files` |  | text | Inferred from its name. |  |
| `OneDrive sites` |  | text | Inferred from its name. |  |
| `Can read Sharepoint sites and files` |  | yes or no | Inferred from its name. |  |
| `Sharepoint files` |  | text | Inferred from its name. |  |
| `Sharepoint sites` |  | text | Inferred from its name. |  |
| `Can extend to Graph connector` |  | yes or no | Yes when the agent uses a Copilot connector. |  |
| `Graph connector details` |  | text | Inferred from its name. |  |
| `Can generate images using user prompt` |  | yes or no | Yes when the agent can create images. |  |
| `Can use code interpreter` |  | yes or no | Yes when the agent can run code. |  |
| `Contains uploaded files` |  | yes or no | Yes when files were uploaded into the agent. |  |
| `Uploaded files` |  | text | Names of these files, separated by a semicolon. |  |
| `Instructions` |  | text | Instructions written by the creator, in full. | Some agents only show a reference to a file, such as $[file('…')]. |
| `Groups shared` |  | integer | Number of groups the agent is shared with. |  |
| `Users shared` |  | integer | Number of people the agent is shared with. |  |
| `Deployment` |  | text | Deployment status. |  |
| `Run Time` |  | integer | Inferred from its name. Only zeros in the files read so far. |  |
| `Tags` |  | text | Inferred from its name. Empty in the files read so far. |  |
| `Last used` |  | date | Inferred from its name. Empty in the files read so far: take the last activity from the Agents report. |  |

**Pitfalls**

- Contains names, addresses and the full instructions of every agent: do not share this file.
- The same Copilot Studio agent can appear twice, shared by its creator and published by your organization. Microsoft describes this as expected.
- Title ID matches the Agents report, Bot Id matches the Power Platform credit reports: this file links the two.
- The file has far more agents than the Agents report, which only lists the ones used in the period.

## 18. Directory, department of each person

- **Where**: Microsoft Entra admin center, Entra ID > Users > All users > Download users
- **File**: `users.csv`
- **One row**: One row per account.
- **Who is in it**: All the accounts of the directory, or only those of the filter that was applied before the download.
- **Period**: Not applicable: this is a list, not consumption.
- **Freshness**: The state of the directory when the file is downloaded.
- **Documentation**: https://learn.microsoft.com/entra/identity/users/users-bulk-download
- **English headers**: from the documentation, never seen in a file

| Column | French name, if different | Type | Meaning | Note |
|---|---|---|---|---|
| `userPrincipalName` or `User principal name` or `UPN` | `Nom d’utilisateur principal` or `Nom d'utilisateur principal` or `Utilisateur principal` | person | Sign-in name. It links the department to the usage reports. |  |
| `department` or `Division` | `Service` or `Direction` or `Département` | text | Department written in the directory. |  |
| `displayName` or `Display name` | `Nom d’affichage` or `Nom d'affichage` or `Nom complet` | person | Display name. It links the owner of a flow or an app to an account. |  |
| `id` or `Object ID` or `objectId` | `ID d’objet` or `ID d'objet` | identifier | ID of the account. It links the Power Platform requests to a person. |  |

**Pitfalls**

- I have not opened a real file: the headers come from the Microsoft documentation.
- Only the account, its ID, the name and the department are read and kept. The other columns, such as phone numbers and addresses, are left out.
- The department is only as good as the directory: accounts without a department are listed as such.
- Any CSV file with these two columns works, for example a list prepared by your HR team.

## 19. Power Platform inventory

- **Where**: Power Platform admin center, Manage > Inventory > Download
- **File**: `Inventory.csv`
- **One row**: One row per agent, app, flow or site.
- **Who is in it**: Every element of every environment that your role can see.
- **Period**: Not applicable: this is an inventory, not consumption.
- **Freshness**: The state of the inventory when the file is downloaded.
- **Documentation**: https://learn.microsoft.com/power-platform/admin/power-platform-inventory

| Column | French name, if different | Type | Meaning | Note |
|---|---|---|---|---|
| `Item name` | `Nom de l’élément` | text | Name of the element. |  |
| `Item type` | `Type d’élément` | text | Agent, canvas app, model-driven app, cloud flow, agent flow, site… |  |
| `Item ID` | `ID d’élément` | identifier | ID of the element. For a Copilot Studio agent, the same as in the credit reports. |  |
| `Status` | `Statut` | text | Status, for example Available, Activated, Suspended or Deactivated. |  |
| `Owner` | `Propriétaire` | person | Display name of the owner. |  |
| `Modified on` | `Modifié le` | date, in the order of the console language | Date of the last change. |  |
| `Last modified by` | `Auteur de la dernière modification` | person | Person who made the last change. |  |
| `Created on` | `Créé le` | date, in the order of the console language | Creation date. |  |
| `Created by` | `Créé par` | person | Person who created the element. |  |
| `Connectors` | `Connecteurs` | text | Connectors used, separated by commas. |  |
| `Environment` | `Environnement` | text | Name of the environment. |  |
| `Environment ID` | `ID d’environnement` | identifier | ID of the environment. | The case of the letters varies from one row to another. |
| `Environment type` | `Type d’environnement` | text | Production, default, sandbox, trial, developer or Dataverse for Teams. |  |
| `Environment region` | `Région de l’environnement` | text | Region of the environment. |  |
| `Managed environment` | `Environnement géré` | yes or no | Managed environment or not. |  |
| `Environment group` | `Groupe d’environnements` | text | Group of environments. |  |
| `Environment group ID` | `ID de groupe d’environnements` | identifier | ID of the group of environments. |  |

**Pitfalls**

- An environment without any app, flow or agent has no row: it does not appear.
- The owner is a display name, without an address. Two people with the same name cannot be told apart.
- Model-driven apps have no owner in this export, and agents have no date of last change.
- The owner of a flow is the person who created it. Microsoft states that this column is not updated.
- An AI administrator does not see canvas apps, model-driven apps and cloud flows. A Power Platform administrator or a global reader sees everything.
- Dates follow the language of the console, with a two-digit year. December 3, 2026 is “12/03/26” in English and “03/12/26” in French.
- A French console names the file “Stock.csv” and translates the headers, the types and the statuses.

## 20. Dataverse storage, per environment and day

- **Where**: Power Platform admin center, Licensing > Dataverse > Download > Start
- **File**: `EntitlementConsumptionTenantDetailsReport_Database_File_Log_30.csv`
- **One row**: One row per environment, day and type of storage.
- **Who is in it**: Every environment with a Dataverse database.
- **Period**: 30 days or more, chosen before the download. Every row has a date.
- **Freshness**: The report is prepared in a few minutes, then stays one day in the download pane.
- **Documentation**: https://learn.microsoft.com/power-platform/admin/capacity-storage

| Column | French name, if different | Type | Meaning | Note |
|---|---|---|---|---|
| `BillingPlan Id` |  | identifier | ID of the Azure billing plan. |  |
| `BillingPlan Name` |  | text | Name of the billing plan. |  |
| `Environment Id` |  | identifier | ID of the environment. |  |
| `Environment Name` |  | text | Name of the environment. |  |
| `Capacity Type` |  | text | Type of storage: database, file or log. |  |
| `Entitled Quantity` |  | number | Capacity allocated to the environment, in megabytes. |  |
| `Prepaid Consumed Quantity` |  | number | Storage held that day on the prepaid capacity, in megabytes. |  |
| `Pay as you go Consumed Quantity` |  | number | Storage held that day as pay-as-you-go, in megabytes. |  |
| `Usage Date` |  | date, month first | Day of the measure. |  |

**Pitfalls**

- Same columns and almost the same file name as the credits per environment. Only the capacity type tells them apart.
- Each value is the storage held that day, in megabytes. Adding the days up means nothing: only the last day counts.
- The last day is not the same for every environment.
- The default environment only counts what exceeds its included storage. Trial, developer and Teams environments show zero.
- The entitled quantity is zero on every row: the capacity of the organization is only on the screen.

## 21. Power Platform requests, licensed users

- **Where**: Power Platform admin center, Licensing > Capacity add-ons > Download reports > New > Microsoft Power Platform requests > Licensed User
- **File**: `00000000-0000-0000-0000-000000000000_PowerPlatformRequestLicensedUser_2026_11_28_2026_12_31.csv`
- **One row**: One row per environment, person, day and license.
- **Who is in it**: People with a license whose flows ran.
- **Period**: About one month. Every row has a date.
- **Freshness**: The report is prepared in a few minutes, then stays 30 days in the list. Preview.
- **Documentation**: https://learn.microsoft.com/power-platform/admin/api-request-limits-allocations

| Column | French name, if different | Type | Meaning | Note |
|---|---|---|---|---|
| `Environment ID` |  | identifier | ID of the environment. |  |
| `Environment Name` |  | text | Name of the environment. |  |
| `Caller ID` |  | identifier | ID of the person in Microsoft Entra. |  |
| `Caller Type` |  | text | Type of caller. |  |
| `Usage Datetime` |  | date | Day of the requests. |  |
| `Entitled Quantity` |  | number | Requests allowed per day by the license of this row. |  |
| `Total consumed quantity` |  | number | Total of the requests. |  |
| `Power Automate Requests` |  | number | Requests made by the flows of this person. |  |

**Pitfalls**

- A person with several licenses has several rows for the same day, with the same number of requests. Adding them up counts the same requests several times.
- Only the requests of Power Automate are counted.
- The person is an ID, without a name. The flow is not named.
- The daily limit shows 0 for people licensed through Power Apps per app. Microsoft states that it is 6,000.
- The limit of this report is per person. Until a rollout that starts in April 2027, Microsoft applies a higher limit, per flow.

## 22. Power Platform requests, without a licensed user

- **Where**: Power Platform admin center, Licensing > Capacity add-ons > Download reports > New > Microsoft Power Platform requests > Non-licensed User
- **File**: `00000000-0000-0000-0000-000000000000_PowerPlatformRequestNonLicensedUser_2026_11_28_2026_12_31.csv`
- **One row**: One row per environment, identity, flow and day.
- **Who is in it**: Application, non-interactive and system identities.
- **Period**: About one month. Every row has a date.
- **Freshness**: The report is prepared in a few minutes, then stays 30 days in the list. Preview.
- **Documentation**: https://learn.microsoft.com/power-platform/admin/api-request-limits-allocations

| Column | French name, if different | Type | Meaning | Note |
|---|---|---|---|---|
| `Environment ID` |  | identifier | ID of the environment. |  |
| `Environment Name` |  | text | Name of the environment. |  |
| `Caller ID` |  | identifier | ID of the identity. |  |
| `Caller Type` |  | text | System, non-interactive or application. |  |
| `Resource Type` |  | text | Type of resource. Power Automate only for now. |  |
| `Resource ID` |  | identifier | ID of the flow. |  |
| `Meter Category` |  | text | Meter. |  |
| `Meter Subcategory` |  | text | Detail of the meter. |  |
| `Usage Datetime` |  | date | Day of the requests. |  |
| `Consumed Quantity` |  | number | Requests made that day. |  |

**Pitfalls**

- The first line is a sentence with the daily entitlement of the organization. The headers are on the second line.
- These identities share one entitlement for the whole organization.

## 23. Power Platform requests, flows with their own license

- **Where**: Power Platform admin center, Licensing > Capacity add-ons > Download reports > New > Microsoft Power Platform requests > Per Flow Licensed Flows
- **File**: `00000000-0000-0000-0000-000000000000_PowerPlatformRequestPerFlowLicensedFlows_2026_11_28_2026_12_31.csv`
- **One row**: One row per flow and day.
- **Who is in it**: Flows with a Process or per flow license.
- **Period**: About one month. Every row has a date.
- **Freshness**: The report is prepared in a few minutes, then stays 30 days in the list. Preview.
- **Documentation**: https://learn.microsoft.com/power-platform/admin/api-request-limits-allocations

| Column | French name, if different | Type | Meaning | Note |
|---|---|---|---|---|
| `Environment ID` |  | identifier | ID of the environment. |  |
| `Environment Name` |  | text | Name of the environment. |  |
| `Environment Region` |  | text | Region of the environment. |  |
| `Caller ID` |  | identifier | ID of the flow. |  |
| `Caller Type` |  | text | Type of caller. |  |
| `Flow Group ID` |  | identifier | ID of the group of flows that shares a license. |  |
| `Usage Datetime` |  | date | Day of the requests. |  |
| `Entitled Quantity` |  | number | Requests allowed per day. |  |
| `Consumed Quantity` |  | number | Requests made that day. |  |

**Pitfalls**

- Empty when no flow has its own license.
