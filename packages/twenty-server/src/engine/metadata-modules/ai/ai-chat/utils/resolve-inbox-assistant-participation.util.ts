import { AiChatAssistantMode } from 'src/engine/core-modules/workspace/enums/ai-chat-assistant-mode.enum';
import { InboxAudience } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-audience.enum';

export const resolveInboxAssistantParticipation = ({
  mode,
  audience,
  isAssistantParticipant,
  isAssistantMentioned,
  isInitialAssistantParticipant,
  isInitialMessage = false,
}: {
  mode: AiChatAssistantMode;
  audience: InboxAudience;
  isAssistantParticipant: boolean;
  isAssistantMentioned: boolean;
  isInitialAssistantParticipant?: boolean;
  isInitialMessage?: boolean;
}): boolean => {
  if (audience === InboxAudience.ASSISTANT_CHAT) {
    return true;
  }

  if (mode === AiChatAssistantMode.NEVER) {
    return false;
  }

  if (
    audience === InboxAudience.DIRECT_MESSAGE &&
    mode === AiChatAssistantMode.AUTOMATIC
  ) {
    return true;
  }

  if (audience === InboxAudience.DIRECT_MESSAGE && isInitialMessage) {
    return isAssistantMentioned;
  }

  const selectedParticipation = isInitialMessage
    ? (isInitialAssistantParticipant ?? isAssistantParticipant)
    : isAssistantParticipant;

  return selectedParticipation || isAssistantMentioned;
};
