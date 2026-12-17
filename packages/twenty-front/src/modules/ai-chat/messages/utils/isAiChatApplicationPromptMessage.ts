import { type ExtendedUIMessage } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { INBOX_MESSAGE_ROLE } from '@/ai-chat/messages/constants/InboxMessageRole';

export const isAiChatApplicationPromptMessage = (
  message: Pick<ExtendedUIMessage, 'role' | 'metadata'>,
): boolean =>
  message.role === INBOX_MESSAGE_ROLE.USER &&
  isDefined(message.metadata?.senderApplicationId) &&
  !isDefined(message.metadata?.senderWorkspaceMemberId);
