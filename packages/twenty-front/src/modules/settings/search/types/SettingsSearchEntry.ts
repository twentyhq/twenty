import { type IconComponent } from 'twenty-ui/icon';

export type SettingsSearchEntry = {
  id: string;
  label: string;
  keywords: string[];
  breadcrumb: string[];
  breadcrumbKeywords?: string[];
  Icon: IconComponent;
  link: string;
};
