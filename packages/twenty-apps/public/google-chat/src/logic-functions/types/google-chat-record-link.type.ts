import { type GOOGLE_CHAT_LINK_PREVIEW_OBJECT_NAMES } from 'src/logic-functions/constants/google-chat-link-preview-object-names';

export type GoogleChatRecordLink = {
  objectNameSingular: (typeof GOOGLE_CHAT_LINK_PREVIEW_OBJECT_NAMES)[number];
  recordId: string;
  url: string;
};
