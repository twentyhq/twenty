import {
  DEFAULT_AI_CHAT_ASSISTANT_PROFILE,
  type AiChatAssistantProfile,
} from 'twenty-shared/ai';
import { doNotTranslate } from 'twenty-shared/i18n';

export const SETTINGS_AI_ASSISTANT_PRESETS = [
  DEFAULT_AI_CHAT_ASSISTANT_PROFILE,
  {
    displayName: doNotTranslate('Hugo'),
    avatarShape: 'circle',
    avatarColor: 'orange',
    avatarFace: 'wink',
    isAvatarAnimated: false,
  },
  {
    displayName: doNotTranslate('Jules'),
    avatarShape: 'cloud',
    avatarColor: 'sky',
    avatarFace: 'happy',
    isAvatarAnimated: false,
  },
  {
    displayName: doNotTranslate('Louis'),
    avatarShape: 'clover',
    avatarColor: 'green',
    avatarFace: 'curious',
    isAvatarAnimated: false,
  },
  {
    displayName: doNotTranslate('Margot'),
    avatarShape: 'cookie',
    avatarColor: 'purple',
    avatarFace: 'surprised',
    isAvatarAnimated: false,
  },
  {
    displayName: doNotTranslate('Simone'),
    avatarShape: 'pill',
    avatarColor: 'pink',
    avatarFace: 'love',
    isAvatarAnimated: false,
  },
  {
    displayName: doNotTranslate('Colette'),
    avatarShape: 'gem',
    avatarColor: 'turquoise',
    avatarFace: 'default',
    isAvatarAnimated: false,
  },
] as const satisfies readonly AiChatAssistantProfile[];
