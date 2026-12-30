# Copilot Export Reader

**Drop your Microsoft 365 Copilot CSV exports on a page. Get a dashboard with your logo on it.**

Created by&nbsp; <a href="https://ouithink.fr"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/ouithink-dark.png"><img src="docs/ouithink-light.png" alt="OuiThink" height="16"></picture></a>

One HTML file, offline, no installation, no account. Your files never leave your computer.

[**Try it with fictional data**](https://damienmzr.github.io/copilot-export-reader/?demo) · [Download the page](https://github.com/damienmzr/copilot-export-reader/releases/latest) · [Every export, column by column](docs/dictionary.md)

![Overview with fictional data: active licenses, apps, capacity, candidates for a license, agents, credits and Cowork tasks](docs/overview.png)

Microsoft spreads Copilot usage, agents and credits over several admin centers. This page reads the native exports, links the people, the agents and the credits, and never adds up two sources.

| Tab | What you see |
|---|---|
| Overview | Everything on one screen |
| Priorities | What deserves a decision: capacity, spending limits, agents with one user or no owner, idle licenses |
| Adoption | Apps, regularity, licenses without usage, candidates for a license |
| Agents | The whole registry by publisher, tool and status, then the agents really used |
| Power Platform | Environments, flows, apps, agents and sites: where they are, who owns them, what they consume |
| Credits | Agents, automations and AI tools, capacity, environments, billed features |
| People | One line per person, with filters |
| Cowork | Tasks, estimated cost, spending limits, models |

**Priorities** only shows counts and shares read in your exports, each with its list. The alert on capacity and spending limits is yours to set: 80% by default.

![Priorities tab: allocated capacity, weight of the first names, agents used by one person](docs/priorities.png)

**Click a person, an agent or an app** to open its sheet: instructions, owner, users, credits. Each sheet has its own export. **Present** shows one number at a time, full screen.

| Agents | An agent |
|---|---|
| ![Agents tab: 41 agents in the registry, by publisher](docs/agents.png) | ![Sheet of an agent: people, responses, credits](docs/agent.png) |

## Use it

1. Download `copilot-export-reader.html` from the [latest release](https://github.com/damienmzr/copilot-export-reader/releases/latest) and open it in a recent browser.
2. Drop your exports, all at once. Not sure where they are? The page lists the menu path of each one.
3. In **Files**, confirm the period of the exports that do not contain it.

The same dashboard also runs on a SharePoint page, for a team: see [`sharepoint/`](sharepoint/README.md).

Twenty-three files are recognized, with English or French headers: Copilot, Copilot Chat, Copilot Search, Agents (three tabs), agent registry (list of agents, active users), Cowork, Cost Management (four views), Copilot Studio credits (three reports), Power Platform (inventory, Dataverse storage, three reports on requests), apps, and the list of users of Microsoft Entra. One is enough to start.

The list of users adds the **department** of each person, with a filter in **People**. Only the account, its ID, the name and the department are read and kept: phone numbers, addresses and the other columns are left out. The name and the ID link the flows, the apps and the requests of the Power Platform to a person.

## One domain at a time

When the exports contain several domains, a selector at the top of the page keeps one of them, on every tab, in the presentation and in the workbook: its people, their agents, their credits, the flows and the apps that they own. An export that only knows the whole organization, such as the credits per environment and day or the storage, is left out and the page says so.

## Power Platform

One tab for the environments (type, managed or not, credits, Dataverse storage, requests) and for every flow, app, agent and site: where it is, who owns it, its status, its connectors. A click opens the sheet of an environment or of an element. The credits of an agent join its entry in the inventory by its ID. An admin center in French names the inventory `Stock.csv`: it is read the same way.

![Power Platform tab with fictional data: environments, then flows, apps, agents and sites](docs/power-platform.png)

## Privacy

- The page has no network access: its [content security policy](src/page.html) blocks every connection.
- Nothing is stored either, unless you tick **Keep my files and settings on this computer**. The exports then stay in this browser, not encrypted, until you untick it. Another local HTML page opened in the same browser could read them: leave it unticked on a shared computer. `"keep": true` in the configuration ticks it from the start.
- Names are replaced with numbers by default. **Hide names** shows or hides them. Agent names and instructions stay readable: check them before you share your screen.
- The page you save from **Customize** contains your settings and your logo, never your exports.
- This data is not meant to evaluate individuals. Check your internal rules before you share a list of people.

## Make it yours

**Without code.** Open **Customize**: display, title, organization, logo, colors, thresholds, tabs, blocks of the overview. Then **Save my page** and share the file with your team.

**Three displays, same numbers.** *Visual* draws people, agents and credits. *Classic* uses bars and curves. *Figures* only keeps numbers and tables.

**With a configuration file.** You need [Node.js](https://nodejs.org) 22 or later. There is nothing to install.

```sh
git clone https://github.com/damienmzr/copilot-export-reader
cd copilot-export-reader
node tools/build.mjs my-config.json my-dashboard.html
```

Your file only needs what you change from [`config.json`](config.json):

```json
{
  "title": "Copilot at Contoso",
  "logo": "logo.png",
  "colors": { "header": "#0a2540" },
  "licenses": 300,
  "purchasedLicenses": 320,
  "display": "classic",
  "tabs": ["overview", "priorities", "agents", "credits"],
  "icons": { "Word": "icons/word.svg", "HR Questions": "icons/hr.png" }
}
```

The page comes with its own neutral icons. `icons` replaces them, by name of app, tool, publisher or agent. `agentIcons` does the same for a long list of store agents: it never applies to an agent created in-house with the same name. Microsoft and publisher logos are not included: use yours under their own terms.

**With code.** Plain JavaScript, no framework, no dependency.

| Folder | Content |
|---|---|
| `schemas/` | One file per export: headers, meaning of each column, period, pitfalls |
| `src/reader.js` | Reads and checks the files, computes the numbers |
| `src/links.js` | Links people, agents, apps and credits |
| `src/views/` | One file per tab |
| `src/workbook.js`, `src/xlsx.js` | Sheets of the Excel workbook, and the writer of the file |
| `src/swarm.js`, `src/shapes.js`, `src/style.css` | Drawings and appearance |
| `lang/` | One file per language |
| `examples/` | Fictional exports and the script that writes them |
| `powerquery/` | The same reading for Excel and Power BI |

- **Add a tab**: copy a file of `src/views/`, import it in `src/app.js`, add it to `TABS`, then to `tabs` in `config.json`.
- **Add a language**: `node tools/language.mjs de > lang/de.json` lists the sentences to translate. The language selector finds the file by itself.
- **Microsoft renamed a column**: add the new name next to the old one in `schemas/`. Old files stay readable.

`npm run check` rewrites the examples and the documentation, runs the tests and builds the page.

## Update

The page cannot look for a new version by itself: it has no network access. On GitHub, **Watch > Custom > Releases** tells you when there is one.

1. Download the new page and open it.
2. **Customize > Load my settings**, then choose your old page or your `config.json`. Title, logo, colors, thresholds and tabs come back. A tab added since then is shown: untick it in **Tabs** if you do not want it.
3. **Save my page**.

With a clone, `git pull` and build again with the same configuration file.

## Excel, Power BI and other tools

- **Export > Download the Excel workbook** gives one `.xlsx` with everything linked: summary, priorities, one row per person, one row per agent, who uses which agent, apps, credits, costs, registry sessions, hosted apps, Power Platform elements, environments, requests and sources. One table per sheet, with filters. An export you did not add leaves its sheet out. Instructions, descriptions and file names of the agents stay out of it.
- **Export** also gives nine clean CSV tables: ISO dates, decimal points, and a `source_id` that links each row to its export.
- [`powerquery/CopilotExports.pq`](powerquery/CopilotExports.pq) reads a whole folder of exports. Paste it in a blank query named `CopilotExports`, then:

  ```powerquery
  = CopilotExports("C:\Copilot exports", "pp-agents")
  ```

- Eight measures are ready in [`measures.dax`](powerquery/measures.dax), or [`measures-semicolon.dax`](powerquery/measures-semicolon.dax) if your computer uses semicolons.

## Good to know

- Credits and costs are the ones in the exports. **Your Microsoft invoices are authoritative.**
- Without the agent registry, the origin of an agent is deduced, and the page says so. The harness of a Copilot Studio agent is deduced from its billed features.
- Exports of the Copilot Dashboard, the Agent Dashboard and Copilot Code are not read yet.
- Some English headers come from the Microsoft documentation: the [dictionary](docs/dictionary.md) says which.

If a file is not recognized, [send its header row](https://github.com/damienmzr/copilot-export-reader/issues/new/choose). **Never send a real export, even anonymized.**

## License

[MIT](LICENSE) for the code. The Outfit font is under the [SIL Open Font License](src/fonts/OFL.txt). The OuiThink name and logo are not covered by the MIT license.

Independent project by [Damien Mazier](https://ouithink.fr), not affiliated with Microsoft. Microsoft, Microsoft 365, Copilot, Power BI and Excel are trademarks of the Microsoft group of companies.
