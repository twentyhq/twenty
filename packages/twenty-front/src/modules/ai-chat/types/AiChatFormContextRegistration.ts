import { type AiChatFormContextField } from '@/ai-chat/types/AiChatFormContext';

export type AiChatFormContextRegistration = {
  label: string;
  readFields: () => AiChatFormContextField[];
  mainPath: string;
  sidePanelPageId?: string;
  isDetachedFromSidePanel: boolean;
  lastFocusedFieldName?: string;
  lastFocusedAt?: number;
};
