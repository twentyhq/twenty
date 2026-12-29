import { type ExtendedUIMessage } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { getAiChatAgentTriggerPromptDetails } from '@/ai-chat/messages/utils/getAiChatAgentTriggerPromptDetails';
import { INBOX_MESSAGE_ROLE } from '@/ai-chat/messages/constants/InboxMessageRole';

export const isAiChatApplicationPromptMessage = (
  message: Pick<ExtendedUIMessage, 'role' | 'metadata' | 'parts'>,
): boolean =>
  message.role === INBOX_MESSAGE_ROLE.USER &&
  // a subscription of the conversation posts in the name of its member
  (isDefined(getAiChatAgentTriggerPromptDetails(message)) ||
    (isDefined(message.metadata?.senderApplicationId) &&
      !isDefined(message.metadata?.senderWorkspaceMemberId)));
