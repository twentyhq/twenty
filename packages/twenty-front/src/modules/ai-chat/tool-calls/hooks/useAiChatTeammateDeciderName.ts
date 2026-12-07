import { isDefined } from 'twenty-shared/utils';

import { getAiChatSenderLabel } from '@/ai-chat/utils/getAiChatSenderLabel';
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

  if (
    !isDefined(decidedByWorkspaceMemberId) ||
    decidedByWorkspaceMemberId === currentWorkspaceMember?.id
  ) {
    return undefined;
  }

  return getAiChatSenderLabel({
    sender: currentWorkspaceMembers.find(
      (member) => member.id === decidedByWorkspaceMemberId,
    ),
    isCurrentWorkspaceMember: false,
  });
};
