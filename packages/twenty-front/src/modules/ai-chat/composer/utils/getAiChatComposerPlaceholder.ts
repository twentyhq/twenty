import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { formatAiChatParticipantNames } from '@/ai-chat/composer/utils/formatAiChatParticipantNames';
import { getAiChatParticipantShortName } from '@/ai-chat/composer/utils/getAiChatParticipantShortName';
import { type PartialWorkspaceMember } from '@/settings/roles/types/RoleWithPartialMembers';

type GetAiChatComposerPlaceholderArgs = {
  hasApprovalComposer: boolean;
  isDirectMessage: boolean;
  isAssistantParticipant: boolean;
  workspaceMembers: PartialWorkspaceMember[];
  assistantDisplayName: string;
};

export const getAiChatComposerPlaceholder = ({
  hasApprovalComposer,
  isDirectMessage,
  isAssistantParticipant,
  workspaceMembers,
  assistantDisplayName,
}: GetAiChatComposerPlaceholderArgs): MessageDescriptor => {
  if (isDirectMessage) {
    return msg`Write a message...`;
  }

  if (hasApprovalComposer) {
    return msg`Ask for changes...`;
  }

  if (!isNonEmptyArray(workspaceMembers)) {
    return isAssistantParticipant
      ? msg`Ask, search or make anything...`
      : msg`Write a message...`;
  }

  const recipientName = formatAiChatParticipantNames([
    ...(isAssistantParticipant ? [assistantDisplayName] : []),
    ...workspaceMembers.map(getAiChatParticipantShortName),
  ]);

  return msg`Message ${recipientName}`;
};
