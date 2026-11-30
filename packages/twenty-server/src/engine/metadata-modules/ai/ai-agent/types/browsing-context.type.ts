export type BrowsingContextFormField = {
  name: string;
  label: string;
  value: string;
  isChanged: boolean;
};

export type BrowsingContextForm = {
  id: string;
  label: string;
  fields: BrowsingContextFormField[];
  lastFocusedFieldName?: string;
};

export type BrowsingContextType =
  | {
      type: 'recordPage';
      objectNameSingular: string;
      recordId: string;
      pageLayoutId?: string;
      activeTabId?: string | null;
    }
  | {
      type: 'listView';
      objectNameSingular: string;
      viewId: string;
      viewName: string;
      filterDescriptions: string[];
    }
  | {
      type: 'settingsPage';
      path: string;
      forms?: BrowsingContextForm[];
    };
