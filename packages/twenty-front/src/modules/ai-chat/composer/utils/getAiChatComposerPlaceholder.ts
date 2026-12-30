import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { formatAiChatParticipantNames } from '@/ai-chat/composer/utils/formatAiChatParticipantNames';
import { getAiChatParticipantShortName } from '@/ai-chat/composer/utils/getAiChatParticipantShortName';
import { type PartialWorkspaceMember } from '@/settings/roles/types/RoleWithPartialMembers';

type GetAiChatComposerPlaceholderArgs = {
  hasApprovalComposer: boolean;
  isDirectMessage: boolean;
  isAssistantParticipant: boolean;
  workspaceMembers: PartialWorkspaceMember[];
  assistantDisplayName: string;
  channelName: string | undefined;
};

const getMessageRecipientPlaceholder = (
  recipientName: string,
): MessageDescriptor => msg`Message ${recipientName}`;

export const getAiChatComposerPlaceholder = ({
  hasApprovalComposer,
  isDirectMessage,
  isAssistantParticipant,
  workspaceMembers,
  assistantDisplayName,
  channelName,
}: GetAiChatComposerPlaceholderArgs): MessageDescriptor => {
  if (isDirectMessage) {
    return msg`Write a message...`;
  }

  if (hasApprovalComposer) {
    return msg`Ask for changes...`;
  }

  if (isNonEmptyArray(workspaceMembers)) {
    return getMessageRecipientPlaceholder(
      formatAiChatParticipantNames([
        ...(isAssistantParticipant ? [assistantDisplayName] : []),
        ...workspaceMembers.map(getAiChatParticipantShortName),
      ]),
    );
  }

  if (isAssistantParticipant) {
    return msg`Ask, search or make anything...`;
  }

  return isDefined(channelName)
    ? getMessageRecipientPlaceholder(channelName)
    : msg`Write a message...`;
};
