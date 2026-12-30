declare interface ICopilotDashboardWebPartStrings {
  Title: string;
  Loading: string;
  NoFolder: string;
  Failed: string;
  NotFound: string;
  NoAccess: string;
  PaneDescription: string;
  FolderLabel: string;
  FolderHelp: string;
  FolderExample: string;
}

declare module 'CopilotDashboardWebPartStrings' {
  const strings: ICopilotDashboardWebPartStrings;
  export = strings;
}
