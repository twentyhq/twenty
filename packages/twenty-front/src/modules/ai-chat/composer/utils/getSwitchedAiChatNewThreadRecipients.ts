import { isDefined } from 'twenty-shared/utils';

import { AI_CHAT_NEW_THREAD_DEFAULT_RECIPIENTS } from '@/ai-chat/composer/constants/AiChatNewThreadDefaultRecipients';
import { type AiChatNewThreadRecipients } from '@/ai-chat/composer/types/AiChatNewThreadRecipients';

export const getSwitchedAiChatNewThreadRecipients = ({
  recipients,
  channelId,
  directMessageWorkspaceMemberIds,
}: {
  recipients: AiChatNewThreadRecipients;
  channelId: string | null;
  directMessageWorkspaceMemberIds?: string[];
}): AiChatNewThreadRecipients => {
  if (isDefined(directMessageWorkspaceMemberIds)) {
    return {
      channelId: null,
      isAssistantParticipant: false,
      recipientWorkspaceMemberIds: directMessageWorkspaceMemberIds,
    };
  }

  if (!recipients.isAssistantParticipant) {
    return { ...AI_CHAT_NEW_THREAD_DEFAULT_RECIPIENTS, channelId };
  }

  return { ...recipients, channelId };
};
