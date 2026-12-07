import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { type AiChatAssistantProfile } from 'twenty-shared/ai';

export const AI_CHAT_ASSISTANT_AVATAR_FACE_LABELS = {
  default: msg`Default`,
  happy: msg`Happy`,
  wink: msg`Wink`,
  surprised: msg`Surprised`,
  curious: msg`Curious`,
  playful: msg`Playful`,
  love: msg`Love`,
} satisfies Record<AiChatAssistantProfile['avatarFace'], MessageDescriptor>;
