export type BrowsingContextFormField = {
  name: string;
  label: string;
  value: string;
  isChanged: boolean;
};

export type BrowsingContextFormResource = {
  type: string;
  id: string;
};

export type BrowsingContextForm = {
  id: string;
  label: string;
  resource?: BrowsingContextFormResource;
  fields: BrowsingContextFormField[];
  lastFocusedFieldName?: string;
};

type BrowsingPageContextType =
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
    }
  | {
      type: 'otherPage';
    };

export type BrowsingContextType = BrowsingPageContextType & {
  forms?: BrowsingContextForm[];
};
