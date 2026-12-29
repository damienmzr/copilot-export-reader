# Contributing

## One rule

**Never share a real export**, not even anonymized, in an issue, a pull request or a test. The header row is enough. The files in `examples/csv/` are written by `examples/generate.mjs`: change the script, not the files.

## A file is not recognized

Open an issue with the header row, the menu path in the admin center and the language of the console.

## Change something

1. Edit `schemas/`, `src/` or `lang/`.
2. Run `npm run check` (Node.js 22 or later, nothing to install).
3. Open `dist/copilot-export-reader.html`, look at the example in both languages, on a wide and a narrow window.

Three principles:

- a number always shows its source and its period;
- two sources, or two windows of the same report, are never added up;
- no dependency and no network access.

On Windows with Excel, two scripts compare the Power Query function and the measures with the page:

```powershell
pwsh tools/excel/check-queries.ps1 -Folder C:\full\path\to\examples\csv\en
pwsh tools/excel/check-measures.ps1 -Folder C:\full\path\to\examples\csv\en
```

`node tools/inspect.mjs <folder>` reads your own exports and prints types, row counts and alerts, without any name or value.
