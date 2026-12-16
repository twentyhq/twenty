import { type ExtendedUIMessage } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { INBOX_MESSAGE_ROLE } from '@/ai-chat/messages/constants/InboxMessageRole';

export const isAiChatMessageOwn = ({
  message,
  currentWorkspaceMemberId,
  isSenderlessUserMessageOwn,
}: {
  message: Pick<ExtendedUIMessage, 'role' | 'metadata'>;
  currentWorkspaceMemberId: string | undefined;
  isSenderlessUserMessageOwn: boolean;
}) => {
  if (isDefined(message.metadata?.senderApplicationId)) {
    return false;
  }

  const senderWorkspaceMemberId = message.metadata?.senderWorkspaceMemberId;

  if (isDefined(senderWorkspaceMemberId)) {
    return senderWorkspaceMemberId === currentWorkspaceMemberId;
  }

  return message.role === INBOX_MESSAGE_ROLE.USER && isSenderlessUserMessageOwn;
};
