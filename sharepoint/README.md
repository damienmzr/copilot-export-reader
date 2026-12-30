# The dashboard on a SharePoint page

The same dashboard, as a SharePoint web part (SharePoint Framework 1.24). It reads the exports kept in one library. Drop the new exports in the library each month: everyone who can read it sees the same page.

The HTML page still works on its own. Choose one or the other, or keep both.

## Install

You need a SharePoint administrator, and a tenant app catalog.

1. Download `copilot-export-reader.sppkg` from the [latest release](https://github.com/damienmzr/copilot-export-reader/releases/latest). To put your own logo and colors in it, build it instead with [Node.js](https://nodejs.org) 22, 24 or 26:

   ```sh
   node tools/build.mjs config.json sharepoint
   cd sharepoint
   npm install
   npm run build
   ```

   The package is in `sharepoint/sharepoint/solution/`.

2. In the SharePoint admin center, open **More features**, then **Apps**. Upload `copilot-export-reader.sppkg`. Select **Only enable this app**: the other choice, which adds it to all sites, is selected by default. A catalog that was just created can refuse the app: try again about 20 minutes later.
3. On the site, add the app from **Site contents**.
4. Create a library for the exports, for example `Copilot exports`, and drop the CSV files in it.
5. Create the page from **Site contents** > **New** > **Page**: choose **Copilot dashboard** among the full page apps, above the templates of Microsoft, then enter the name of the library. In an ordinary page, add the **Copilot dashboard** web part in a full-width section.

## Who sees what

- **The library decides.** The web part reads with the rights of the visitor. It asks for no permission on Microsoft Graph or any other service.
- **Hide names is a display setting, not a protection.** Anyone who can read the library can open the exports, with the names. Limit the library to the people who need it.
- Nothing is written to the library, and nothing leaves SharePoint.

## Settings for everyone

Open **Customize**, download `config.json`, and drop it in the library next to the exports.

## Good to know

- The compiler must target `es2020`, as set in `tsconfig.json`. With the default of SharePoint Framework, the tabs disappear without an error.
- The library must be on the same site as the page. Files in its subfolders are not read.
- **List of users of Microsoft Entra.** The dashboard only reads the account and the department, but the file in the library keeps its phone numbers and addresses. Keep only these two columns before you drop it.
- Keep the original name of each export: it often contains the period. When it does not, the page uses the date the file was put in the library.
