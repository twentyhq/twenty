import { getAiChatTeammateDeciderName } from '@/ai-chat/tool-calls/utils/getAiChatTeammateDeciderName';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useAiChatTeammateDeciderName = (
  decidedByWorkspaceMemberId: string | undefined,
): string | undefined => {
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const currentWorkspaceMembers = useAtomStateValue(
    currentWorkspaceMembersState,
  );

  return getAiChatTeammateDeciderName({
    decidedByWorkspaceMemberId,
    currentWorkspaceMemberId: currentWorkspaceMember?.id,
    workspaceMembers: currentWorkspaceMembers,
  });
};
