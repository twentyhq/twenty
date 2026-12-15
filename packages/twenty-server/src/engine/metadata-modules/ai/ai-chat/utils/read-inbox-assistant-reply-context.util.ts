import { isBoolean } from '@sniptt/guards';
import { isPlainObject } from 'twenty-shared/utils';

import { type InboxAssistantReplyContext } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-assistant-reply-context.type';
import { type InboxMessagePartWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-message-part.workspace-entity';

export const readInboxAssistantReplyContext = (
  parts:
    | Pick<InboxMessagePartWorkspaceEntity, 'type' | 'providerMetadata'>[]
    | undefined,
): InboxAssistantReplyContext | undefined => {
  for (const part of parts ?? []) {
    if (part.type !== 'text') {
      continue;
    }

    const context = part.providerMetadata?.twenty?.assistantReplyContext;

    if (!isPlainObject(context)) {
      continue;
    }

    if (context.isStructuredRequestContinuation === true) {
      return undefined;
    }

    const { isAssistantMentioned, isDirectAssistantChat } = context;

    if (!isBoolean(isAssistantMentioned) || !isBoolean(isDirectAssistantChat)) {
      continue;
    }

    return { isAssistantMentioned, isDirectAssistantChat };
  }

  return undefined;
};
