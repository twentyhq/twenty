import { type IconComponent } from 'twenty-ui/icon';

export type SettingsSearchEntry = {
  id: string;
  kind: 'page' | 'tab' | 'section';
  label: string;
  keywords: string[];
  breadcrumb: string[];
  Icon: IconComponent;
  link: string;
};
