import { SPHttpClient } from '@microsoft/sp-http';
import type { WebPartContext } from '@microsoft/sp-webpart-base';
import * as strings from 'CopilotDashboardWebPartStrings';

// What the page expects from a file dropped on it.
export interface IExport { name: string; lastModified: number; arrayBuffer: () => Promise<ArrayBuffer>; }
export interface ILibrary { files: IExport[]; settings: string | undefined; library: string; }
interface IListed { Name: string; ServerRelativeUrl: string; TimeLastModified: string; }

const AT_ONCE = 6;

// A name ("Copilot exports"), a path, or the address copied from the browser.
export function folderPath(entered: string, web: string): string {
  const base = web.replace(/\/$/, '');
  if (/^https:\/\//i.test(entered)) {
    const url = new URL(entered);
    return (url.searchParams.get('id') || decodeURIComponent(url.pathname)).replace(/\/Forms\/[^/]*\.aspx$/i, '').replace(/\/$/, '');
  }
  return (entered.startsWith('/') ? entered : `${base}/${entered}`).replace(/\/$/, '');
}

export async function readLibrary(context: WebPartContext, entered: string): Promise<ILibrary> {
  const web = context.pageContext.web, path = folderPath(entered, web.serverRelativeUrl);
  const get = async (what: string, value: string): Promise<Response> => {
    const quoted = encodeURIComponent(`'${value.replace(/'/g, "''")}'`);
    const answer = await context.spHttpClient.get(`${web.absoluteUrl}/_api/web/${what}${what.includes('?') ? '&' : '?'}@p=${quoted}`, SPHttpClient.configurations.v1);
    if (!answer.ok) throw new Error(answer.status === 404 ? strings.NotFound : answer.status === 403 ? strings.NoAccess : `HTTP ${answer.status}`);
    return answer as unknown as Response;
  };
  await get('GetFolderByServerRelativePath(DecodedUrl=@p)?$select=Exists', path);   // the list of files of an unknown folder is empty, not an error
  const listed: IListed[] = (await (await get('GetFolderByServerRelativePath(DecodedUrl=@p)/Files?$select=Name,ServerRelativeUrl,TimeLastModified&$top=5000', path)).json()).value;
  const content = async (f: IListed): Promise<ArrayBuffer> => (await get('GetFileByServerRelativePath(DecodedUrl=@p)/$value', f.ServerRelativeUrl)).arrayBuffer();

  const wanted = listed.filter(f => /\.csv$/i.test(f.Name)), files: IExport[] = [];
  for (let i = 0; i < wanted.length; i += AT_ONCE) {
    files.push(...await Promise.all(wanted.slice(i, i + AT_ONCE).map(async f => {
      const bytes = await content(f);
      return { name: f.Name, lastModified: Date.parse(f.TimeLastModified), arrayBuffer: () => Promise.resolve(bytes) };
    })));
  }
  const saved = listed.filter(f => f.Name.toLowerCase() === 'config.json')[0];
  return { files, settings: saved ? new TextDecoder().decode(await content(saved)) : undefined, library: new URL(encodeURI(path), web.absoluteUrl).href };
}
