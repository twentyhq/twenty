import { isDefined } from 'twenty-shared/utils';

import { type InboxAssistantReplyContext } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-assistant-reply-context.type';

export const buildInboxAssistantReplyProviderMetadata = (
  context: InboxAssistantReplyContext | undefined,
) => {
  if (!isDefined(context)) {
    return undefined;
  }

  return {
    twenty: {
      assistantReplyContext: {
        isAssistantMentioned: context.isAssistantMentioned,
        isDirectAssistantChat: context.isDirectAssistantChat,
      },
    },
  };
};
