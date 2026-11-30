export type SettingsSearchDestination = {
  id: string;
  path: string;
  pathWithoutDefaultTab?: string;
  title: string;
  breadcrumbs: string[];
  keywords: string[];
  objectNamePlural?: string;
};
