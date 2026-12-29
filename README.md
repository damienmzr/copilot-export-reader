# Copilot Export Reader

**Drop your Microsoft 365 Copilot CSV exports on a page. Get a dashboard you can read, check and make your own.**

One HTML file, offline, no installation, no account. Your files never leave your computer.

[**Try it with fictional data**](https://damienmzr.github.io/copilot-export-reader/?demo) · [Download the page](https://github.com/damienmzr/copilot-export-reader/releases/latest) · [Every export, column by column](docs/dictionary.md)

![The overview, with fictional data: usage rate, regularity, apps, credits and agents](docs/overview.png)

## Why

Microsoft spreads Copilot usage and credits over several admin centers. Each report has its own population, its own time window and its own words. Two of them rarely give the same number, and nothing on screen tells you why.

This page reads the native exports and shows, for each number, **where it comes from, which period it covers and who is counted**. It never adds up two sources.

| Tab | Question it answers |
|---|---|
| Overview | Where do we stand? |
| Users | Who uses what? Filters, sorting, one sheet per person |
| Licenses | Which licenses are unused, who could use one? |
| Agents | Which agents are used, by how many people? |
| Credits | Which agents and automations consume the most? |
| Cowork | Tasks, estimated cost, spending limits |
| Indicators | Eight numbers for a monthly review, ready to copy |
| Compare | Why do two reports disagree? |

## Use it

1. Download `copilot-export-reader.html` from the [latest release](https://github.com/damienmzr/copilot-export-reader/releases/latest) and open it in a recent browser.
2. Drop your exports, all at once. Not sure where they are? The page lists the menu path of each one.
3. In **Files**, confirm the period of the exports that do not contain it.

Sixteen exports are recognized, with English or French headers: Copilot, Copilot Chat, Copilot Search, Agents (three tabs), agent registry, Cowork, Cost Management (four views), Copilot Studio credits (three reports) and apps.

### Privacy

- The page has no network access: its [content security policy](src/page.html) blocks every connection. Nothing is stored in the browser either.
- Names are replaced with numbers by default. **Hide names** shows or hides them.
- The page you save from **Customize** contains your settings and your logo, never your exports.
- This data is not meant to evaluate individuals. Check your internal rules before you share a list of people.

## Make it yours

**Without code.** Open **Customize**: title, organization, logo, colors, thresholds, tabs, numbers. Then **Save my page** and share the file with your team.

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
  "tabs": ["overview", "licenses", "credits"]
}
```

**With code.** Plain JavaScript, no framework, no dependency.

| Folder | Content |
|---|---|
| `schemas/` | One file per export: headers, meaning of each column, period, pitfalls |
| `src/reader.js` | Reads and checks the files, computes the numbers |
| `src/views/` | One file per tab |
| `src/charts.js`, `src/style.css` | Charts and appearance |
| `lang/` | One file per language |
| `examples/` | Fictional exports and the script that writes them |
| `powerquery/` | The same reading for Excel and Power BI |

- **Add a tab**: copy a file of `src/views/`, import it in `src/app.js`, add it to `TABS`, then to `tabs` in `config.json`.
- **Add a language**: `node tools/language.mjs de > lang/de.json` lists the sentences to translate. The language selector finds the file by itself.
- **Microsoft renamed a column**: add the new name next to the old one in `schemas/`. Old files stay readable.

`npm run check` rewrites the examples and the documentation, runs the tests and builds the page.

## Excel, Power BI and other tools

- **Export** gives six clean CSV tables: ISO dates, decimal points, and a `source_id` on every row.
- [`powerquery/CopilotExports.pq`](powerquery/CopilotExports.pq) reads a whole folder of exports. Paste it in a blank query named `CopilotExports`, then:

  ```powerquery
  = CopilotExports("C:\Copilot exports", "pp-agents")
  ```

- Eight measures are ready in [`measures.dax`](powerquery/measures.dax), or [`measures-semicolon.dax`](powerquery/measures-semicolon.dax) if your computer uses semicolons.

## What was checked, and what was not

- Fifteen of the sixteen exports were read from real files, downloaded on December 29, 2026 from **one small French-language tenant**. The apps export was only seen without data.
- Five exports have **English headers taken from the documentation**, never seen in a file: the three Agents reports, spending policies and apps. The [dictionary](docs/dictionary.md) says which. Menu paths in English also come from the documentation.
- The Power Query function and the measures give the same results as the page in Excel. **Power BI Desktop was not tested.**
- Exports of the Copilot Dashboard, the Agent Dashboard and Copilot Code are not read yet.
- Credits and costs are the ones in the exports. **Your Microsoft invoices are authoritative.**

If a file is not recognized, [send its header row](https://github.com/damienmzr/copilot-export-reader/issues/new/choose). **Never send a real export, even anonymized.**

## License

[MIT](LICENSE). The Outfit font is under the [SIL Open Font License](src/fonts/OFL.txt).

Independent project by [Damien Mazier](https://ouithink.fr), not affiliated with Microsoft. Microsoft, Microsoft 365, Copilot, Power BI and Excel are trademarks of the Microsoft group of companies.
