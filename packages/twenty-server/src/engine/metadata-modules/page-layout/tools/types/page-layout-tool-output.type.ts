import {
  type PageLayoutTabLayoutMode,
  type PageLayoutType,
  type PageLayoutWidgetPosition,
  type WidgetType,
} from 'twenty-shared/types';

export type PageLayoutWidgetToolOutput = {
  id: string;
  title: string;
  type: WidgetType;
  position: PageLayoutWidgetPosition | null;
  objectName: string | null;
  layout: string | null;
  configuration: object;
};

export type PageLayoutTabToolOutput = {
  id: string;
  title: string;
  icon: string | null;
  layoutMode: PageLayoutTabLayoutMode;
  widgets: PageLayoutWidgetToolOutput[];
};

export type PageLayoutToolOutput = {
  id: string;
  name: string;
  type: PageLayoutType;
  objectName: string | null;
  dashboardId?: string;
  tabs: PageLayoutTabToolOutput[];
};
