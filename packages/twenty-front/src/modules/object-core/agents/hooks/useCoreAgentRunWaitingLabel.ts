import { useLingui } from '@lingui/react/macro';
import { isDefined, isNonEmptyString } from 'twenty-shared/utils';
import { getWorkspaceMemberNameOrEmail } from 'twenty-shared/workspace';

import { aiChatAccessibleChannelsSelector } from '@/ai-chat/threads/states/selectors/aiChatAccessibleChannelsSelector';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { type CoreAgentRun } from '@/object-core/agents/types/CoreAgentRun';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useCoreAgentRunWaitingLabel = ({
  waitingForWorkspaceMemberId,
  waitingForInboxChannelId,
}: Pick<
  CoreAgentRun,
  'waitingForWorkspaceMemberId' | 'waitingForInboxChannelId'
>): string | null => {
  const { t } = useLingui();
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const currentWorkspaceMembers = useAtomStateValue(
    currentWorkspaceMembersState,
  );
  const aiChatAccessibleChannels = useAtomStateValue(
    aiChatAccessibleChannelsSelector,
  );

  if (isDefined(waitingForWorkspaceMemberId)) {
    if (waitingForWorkspaceMemberId === currentWorkspaceMember?.id) {
      return t`Waiting for you`;
    }

    const workspaceMember = currentWorkspaceMembers.find(
      ({ id }) => id === waitingForWorkspaceMemberId,
    );
    const name = isDefined(workspaceMember)
      ? getWorkspaceMemberNameOrEmail(workspaceMember)
      : null;

    return isNonEmptyString(name) ? t`Waiting for ${name}` : null;
  }

  const channelName = aiChatAccessibleChannels.find(
    ({ id }) => id === waitingForInboxChannelId,
  )?.name;

  return isDefined(channelName) ? t`Waiting for ${channelName}` : null;
};
