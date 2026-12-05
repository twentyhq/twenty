import { isDefined } from 'twenty-shared/utils';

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

  return { ...recipients, channelId };
};
