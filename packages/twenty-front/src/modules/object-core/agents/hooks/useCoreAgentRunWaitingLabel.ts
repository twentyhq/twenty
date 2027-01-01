import { aiChatAccessibleChannelsSelector } from '@/ai-chat/threads/states/selectors/aiChatAccessibleChannelsSelector';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { type CoreAgentRun } from '@/object-core/agents/types/CoreAgentRun';
import { getCoreAgentRunWaitingLabel } from '@/object-core/agents/utils/getCoreAgentRunWaitingLabel';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useCoreAgentRunWaitingLabel = ({
  waitingForWorkspaceMemberId,
  waitingForInboxChannelId,
}: Pick<
  CoreAgentRun,
  'waitingForWorkspaceMemberId' | 'waitingForInboxChannelId'
>): string | null => {
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const currentWorkspaceMembers = useAtomStateValue(
    currentWorkspaceMembersState,
  );
  const aiChatAccessibleChannels = useAtomStateValue(
    aiChatAccessibleChannelsSelector,
  );

  return getCoreAgentRunWaitingLabel({
    waitingForWorkspaceMemberId,
    waitingForInboxChannelId,
    currentWorkspaceMemberId: currentWorkspaceMember?.id,
    workspaceMembers: currentWorkspaceMembers,
    channels: aiChatAccessibleChannels,
  });
};
