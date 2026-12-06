import { isDefined } from 'twenty-shared/utils';

import { AI_CHAT_NEW_THREAD_DEFAULT_RECIPIENTS } from '@/ai-chat/composer/constants/AiChatNewThreadDefaultRecipients';
import { type AiChatNewThreadRecipients } from '@/ai-chat/composer/types/AiChatNewThreadRecipients';
import { type PartialWorkspaceMember } from '@/settings/roles/types/RoleWithPartialMembers';

type GetAiChatDraftParticipantsArgs = {
  hasRecipientField: boolean;
  newThreadRecipients: AiChatNewThreadRecipients;
  currentWorkspaceMembers: PartialWorkspaceMember[];
};

export const getAiChatDraftParticipants = ({
  hasRecipientField,
  newThreadRecipients,
  currentWorkspaceMembers,
}: GetAiChatDraftParticipantsArgs) => {
  const recipients = hasRecipientField
    ? newThreadRecipients
    : AI_CHAT_NEW_THREAD_DEFAULT_RECIPIENTS;

  return {
    isAssistantParticipant: recipients.isAssistantParticipant,
    hasChannel: isDefined(recipients.channelId),
    workspaceMembers: currentWorkspaceMembers.filter(({ id }) =>
      recipients.recipientWorkspaceMemberIds.includes(id),
    ),
  };
};
