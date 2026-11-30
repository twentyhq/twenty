import {
  type AiChatFormContextField,
  type AiChatFormContextResource,
} from '@/ai-chat/types/AiChatFormContext';

export type AiChatFormContextRegistration = {
  label: string;
  resource?: AiChatFormContextResource;
  readFields: () => AiChatFormContextField[];
  mainPath: string;
  sidePanelPageId?: string;
  isReplacedInSidePanel: boolean;
  lastFocusedFieldName?: string;
};
