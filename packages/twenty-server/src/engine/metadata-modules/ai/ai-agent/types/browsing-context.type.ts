export type SettingsExpressionDraftKind =
  | 'validationRule'
  | 'formula'
  | 'formulaCurrencyCode'
  | 'agentTriggerCondition';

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
      draft?: {
        kind: SettingsExpressionDraftKind;
        expression: string;
      };
    };
