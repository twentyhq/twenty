import { type AiChatAssistantProfile } from 'twenty-shared/ai';

export const SETTINGS_AI_ASSISTANT_CUSTOMIZE_PLACEHOLDER = {
  avatarShape: 'flower',
  avatarColor: 'gray',
  avatarFace: 'default',
} as const satisfies Pick<
  AiChatAssistantProfile,
  'avatarShape' | 'avatarColor' | 'avatarFace'
>;
