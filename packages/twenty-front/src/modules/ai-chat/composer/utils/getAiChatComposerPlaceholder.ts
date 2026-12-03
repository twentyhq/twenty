import { t } from '@lingui/core/macro';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { formatAiChatParticipantNames } from '@/ai-chat/composer/utils/formatAiChatParticipantNames';
import { getAiChatParticipantShortName } from '@/ai-chat/composer/utils/getAiChatParticipantShortName';
import { type PartialWorkspaceMember } from '@/settings/roles/types/RoleWithPartialMembers';

type GetAiChatComposerPlaceholderArgs = {
  isDirectMessage: boolean;
  isAssistantParticipant: boolean;
  workspaceMembers: PartialWorkspaceMember[];
  assistantDisplayName: string;
};

export const getAiChatComposerPlaceholder = ({
  isDirectMessage,
  isAssistantParticipant,
  workspaceMembers,
  assistantDisplayName,
}: GetAiChatComposerPlaceholderArgs) => {
  if (isDirectMessage) {
    return t`Write a message...`;
  }

  if (!isNonEmptyArray(workspaceMembers)) {
    return isAssistantParticipant
      ? t`Ask, search or make anything...`
      : t`Write a message...`;
  }

  const recipientName = formatAiChatParticipantNames([
    ...workspaceMembers.map(getAiChatParticipantShortName),
    ...(isAssistantParticipant ? [assistantDisplayName] : []),
  ]);

  return t`Message ${recipientName}`;
};
