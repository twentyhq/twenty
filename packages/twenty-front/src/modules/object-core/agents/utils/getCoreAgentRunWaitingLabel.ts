import { t } from '@lingui/core/macro';
import { isDefined, isNonEmptyString } from 'twenty-shared/utils';
import { getWorkspaceMemberNameOrEmail } from 'twenty-shared/workspace';

import { type AiChatChannel } from '@/ai-chat/threads/types/AiChatChannel';
import { type CoreAgentRun } from '@/object-core/agents/types/CoreAgentRun';
import { type PartialWorkspaceMember } from '@/settings/roles/types/RoleWithPartialMembers';

export const getCoreAgentRunWaitingLabel = ({
  waitingForWorkspaceMemberId,
  waitingForInboxChannelId,
  currentWorkspaceMemberId,
  workspaceMembers,
  channels,
}: Pick<
  CoreAgentRun,
  'waitingForWorkspaceMemberId' | 'waitingForInboxChannelId'
> & {
  currentWorkspaceMemberId: string | undefined;
  workspaceMembers: Pick<PartialWorkspaceMember, 'id' | 'name' | 'userEmail'>[];
  channels: Pick<AiChatChannel, 'id' | 'name'>[];
}): string | null => {
  if (!isDefined(waitingForWorkspaceMemberId)) {
    const channelName = channels.find(
      ({ id }) => id === waitingForInboxChannelId,
    )?.name;

    return isDefined(channelName) ? t`Waiting for ${channelName}` : null;
  }

  if (waitingForWorkspaceMemberId === currentWorkspaceMemberId) {
    return t`Waiting for you`;
  }

  const workspaceMember = workspaceMembers.find(
    ({ id }) => id === waitingForWorkspaceMemberId,
  );
  const memberName = isDefined(workspaceMember)
    ? getWorkspaceMemberNameOrEmail(workspaceMember)
    : null;

  return isNonEmptyString(memberName) ? t`Waiting for ${memberName}` : null;
};
