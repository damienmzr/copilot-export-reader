import { Version } from '@microsoft/sp-core-library';
import { type IPropertyPaneConfiguration, PropertyPaneTextField } from '@microsoft/sp-property-pane';
import { BaseClientSideWebPart } from '@microsoft/sp-webpart-base';
import * as strings from 'CopilotDashboardWebPartStrings';
import { html, run } from './page';
import { type ILibrary, readLibrary } from './library';

export interface ICopilotDashboardWebPartProps {
  folder: string;
}

// The dashboard runs in a frame, so that its styles and those of SharePoint never meet. It reads one library, with the rights of the visitor.
export default class CopilotDashboardWebPart extends BaseClientSideWebPart<ICopilotDashboardWebPartProps> {
  private _shown: string | undefined;
  private _frame: HTMLIFrameElement | undefined;
  private readonly _resize = (): void => {
    if (!this._frame) return;
    const top = this._frame.getBoundingClientRect().top, below = window.innerHeight - top;
    this._frame.style.height = `${Math.max(680, top > 0 && below > 0 ? below : window.innerHeight)}px`;
  };

  protected onInit(): Promise<void> {
    window.addEventListener('resize', this._resize);
    return Promise.resolve();
  }

  public render(): void {
    const folder = (this.properties.folder || '').trim();
    if (this._shown === folder) return;
    this._shown = folder;
    if (!folder) { this._say(strings.NoFolder); return; }
    this._say(strings.Loading);
    readLibrary(this.context, folder).then(library => {
      if (this._shown === folder) this._show(library);
    }).catch((e: Error) => this._say(`${strings.Failed} ${e.message}`));
  }

  private _say(text: string): void {
    const p = document.createElement('p');
    p.textContent = text;
    this._frame = undefined;
    this.domElement.replaceChildren(p);
  }

  private _show(library: ILibrary): void {
    const frame = document.createElement('iframe');
    frame.title = strings.Title;
    frame.allowFullscreen = true;
    frame.style.cssText = 'display:block;width:100%;border:0';
    // SharePoint empties the frame when it moves the web part on the page: it is then written again.
    frame.addEventListener('load', () => {
      const inside = frame.contentWindow, page = frame.contentDocument;
      if (!inside || !page || page.getElementById('view')) return;
      page.open();
      page.write(html);
      page.close();
      Object.assign(inside, { copilotHost: { ...library, language: this.context.pageContext.cultureInfo.currentUICultureName } });
      run(inside);
    });
    this._frame = frame;
    this.domElement.replaceChildren(frame);
    this._resize();
  }

  protected onDispose(): void {
    window.removeEventListener('resize', this._resize);
  }

  protected get dataVersion(): Version {
    return Version.parse('1.0');
  }

  protected getPropertyPaneConfiguration(): IPropertyPaneConfiguration {
    return { pages: [{ header: { description: strings.PaneDescription }, groups: [{ groupFields: [
      PropertyPaneTextField('folder', { label: strings.FolderLabel, description: strings.FolderHelp, placeholder: strings.FolderExample, deferredValidationTime: 1200 })
    ] }] }] };
  }
}
