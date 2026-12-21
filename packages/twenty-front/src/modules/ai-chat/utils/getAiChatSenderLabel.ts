import { t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';
import { getWorkspaceMemberNameOrEmail } from 'twenty-shared/workspace';

import { getAiChatParticipantShortName } from '@/ai-chat/utils/getAiChatParticipantShortName';
import { type PartialWorkspaceMember } from '@/settings/roles/types/RoleWithPartialMembers';

export const getAiChatSenderLabel = ({
  sender,
  isCurrentWorkspaceMember,
  shouldUseShortName = false,
}: {
  sender: Pick<PartialWorkspaceMember, 'name' | 'userEmail'> | undefined;
  isCurrentWorkspaceMember: boolean;
  shouldUseShortName?: boolean;
}) => {
  if (isCurrentWorkspaceMember) {
    return t`You`;
  }

  if (!isDefined(sender)) {
    return t`Former member`;
  }

  return shouldUseShortName
    ? getAiChatParticipantShortName(sender)
    : getWorkspaceMemberNameOrEmail(sender);
};
