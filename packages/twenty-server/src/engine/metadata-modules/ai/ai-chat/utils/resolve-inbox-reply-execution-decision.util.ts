import { isDefined } from 'twenty-shared/utils';

import { AiChatAssistantMode } from 'src/engine/core-modules/workspace/enums/ai-chat-assistant-mode.enum';
import { type InboxAssistantReplyContext } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-assistant-reply-context.type';
import { InboxAudience } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-audience.enum';
import { InboxReplyDecision } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-reply-decision.enum';
import { InboxReplyExecutionDecision } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-reply-execution-decision.enum';
import { resolveInboxReplyDecision } from 'src/engine/metadata-modules/ai/ai-chat/utils/resolve-inbox-reply-decision.util';

export const resolveInboxReplyExecutionDecision = ({
  mode,
  audience,
  isAssistantParticipant,
  context,
}: {
  mode: AiChatAssistantMode;
  audience: InboxAudience;
  isAssistantParticipant: boolean;
  context?: InboxAssistantReplyContext;
}): InboxReplyExecutionDecision => {
  if (!isDefined(context)) {
    return audience === InboxAudience.ASSISTANT_CHAT ||
      mode !== AiChatAssistantMode.NEVER
      ? InboxReplyExecutionDecision.EXECUTE
      : InboxReplyExecutionDecision.SKIP;
  }

  const effectiveAudience =
    audience === InboxAudience.ASSISTANT_CHAT && !context.isDirectAssistantChat
      ? InboxAudience.CONVERSATION
      : audience;
  const replyDecision = resolveInboxReplyDecision({
    mode,
    audience: effectiveAudience,
    isAssistantParticipant,
    isAssistantMentioned: context.isAssistantMentioned,
  });

  if (replyDecision === InboxReplyDecision.SKIP) {
    return InboxReplyExecutionDecision.SKIP;
  }

  if (replyDecision !== InboxReplyDecision.EVALUATE) {
    return InboxReplyExecutionDecision.EXECUTE;
  }

  return context.isDirectAssistantChat
    ? InboxReplyExecutionDecision.REEVALUATE
    : InboxReplyExecutionDecision.EXECUTE;
};
