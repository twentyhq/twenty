import { type AiChatFormContext } from '@/ai-chat/types/AiChatFormContext';

type BrowsingPageContext =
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

export type BrowsingContext = BrowsingPageContext & {
  forms?: AiChatFormContext[];
};
