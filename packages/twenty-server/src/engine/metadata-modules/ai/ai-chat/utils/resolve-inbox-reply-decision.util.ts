import { AiChatAssistantMode } from 'src/engine/core-modules/workspace/enums/ai-chat-assistant-mode.enum';
import { InboxAudience } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-audience.enum';
import { InboxReplyDecision } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-reply-decision.enum';
import { resolveInboxAssistantParticipation } from 'src/engine/metadata-modules/ai/ai-chat/utils/resolve-inbox-assistant-participation.util';

export const resolveInboxReplyDecision = ({
  mode,
  audience,
  isAssistantParticipant,
  isAssistantMentioned,
  isReplyRequested = true,
}: {
  mode: AiChatAssistantMode;
  audience: InboxAudience;
  isAssistantParticipant: boolean;
  isAssistantMentioned: boolean;
  isReplyRequested?: boolean;
}): InboxReplyDecision => {
  if (audience === InboxAudience.ASSISTANT_CHAT) {
    return InboxReplyDecision.ASSISTANT_CHAT_REPLY;
  }

  if (!isReplyRequested) {
    return InboxReplyDecision.SKIP;
  }

  if (mode === AiChatAssistantMode.NEVER) {
    return InboxReplyDecision.SKIP;
  }

  if (isAssistantMentioned) {
    return InboxReplyDecision.REPLY;
  }

  if (mode === AiChatAssistantMode.MENTION_ONLY) {
    return InboxReplyDecision.SKIP;
  }

  const isAssistantParticipating = resolveInboxAssistantParticipation({
    mode,
    audience,
    isAssistantParticipant,
    isAssistantMentioned,
  });

  return isAssistantParticipating
    ? InboxReplyDecision.EVALUATE
    : InboxReplyDecision.SKIP;
};
