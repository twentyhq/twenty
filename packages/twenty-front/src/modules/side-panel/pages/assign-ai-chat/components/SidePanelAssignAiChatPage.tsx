import { isNonEmptyArray } from 'twenty-shared/utils';

import { useAssignAiChatThreads } from '@/ai-chat/threads/hooks/useAssignAiChatThreads';
import { aiChatThreadsAssigneeSummaryFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadsAssigneeSummaryFamilySelector';
import { useSidePanelHistory } from '@/side-panel/hooks/useSidePanelHistory';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { AssignInboxThreadOptions } from '@/side-panel/pages/assign-ai-chat/components/AssignInboxThreadOptions';
import { AssignInboxThreadsTargetedInContextStore } from '@/side-panel/pages/assign-ai-chat/components/AssignInboxThreadsTargetedInContextStore';
import { assignAiChatThreadIdsComponentState } from '@/side-panel/states/assignAiChatThreadIdsComponentState';
import { shouldGoBackAfterAssignAiChatComponentState } from '@/side-panel/states/shouldGoBackAfterAssignAiChatComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';

export const SidePanelAssignAiChatPage = () => {
  const assignAiChatThreadIds = useAtomComponentStateValue(
    assignAiChatThreadIdsComponentState,
  );
  const shouldGoBackAfterAssignAiChat = useAtomComponentStateValue(
    shouldGoBackAfterAssignAiChatComponentState,
  );
  const { sharedAssigneeId, hasAssignee } = useAtomFamilySelectorValue(
    aiChatThreadsAssigneeSummaryFamilySelector,
    { threadIds: assignAiChatThreadIds },
  );
  const { assignAiChatThreads } = useAssignAiChatThreads();
  const { closeSidePanelMenu } = useSidePanelMenu();
  const { goBackFromSidePanel } = useSidePanelHistory();

  if (!isNonEmptyArray(assignAiChatThreadIds)) {
    return <AssignInboxThreadsTargetedInContextStore />;
  }

  const handleAssign = (assigneeWorkspaceMemberId: string | null) => {
    if (shouldGoBackAfterAssignAiChat) {
      goBackFromSidePanel();
    } else {
      void closeSidePanelMenu();
    }
    void assignAiChatThreads({
      threadIds: assignAiChatThreadIds,
      assigneeWorkspaceMemberId,
    });
  };

  return (
    <AssignInboxThreadOptions
      sharedAssigneeId={sharedAssigneeId}
      hasAssignee={hasAssignee}
      onAssign={handleAssign}
    />
  );
};
