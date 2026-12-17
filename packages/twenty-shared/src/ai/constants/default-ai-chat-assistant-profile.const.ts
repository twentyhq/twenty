import { INBOX_ASSISTANT_NAME } from '@/ai/constants/inbox-assistant-name.const';
import { type AiChatAssistantProfile } from '@/ai/types/AiChatAssistantProfile';

export const DEFAULT_AI_CHAT_ASSISTANT_PROFILE = {
  displayName: INBOX_ASSISTANT_NAME,
  avatarShape: 'hexagon',
  avatarColor: 'blue',
  avatarFace: 'default',
  isAvatarAnimated: true,
} as const satisfies AiChatAssistantProfile;
