import { useState } from 'react';
import { useToast } from 'twenty-ui/components/feedback';

import { useAssignAiChatThreads } from '@/ai-chat/threads/hooks/useAssignAiChatThreads';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { useIncrementalFetchAndMutateInboxThreadsTargetedInContextStore } from '@/inbox/hooks/useIncrementalFetchAndMutateInboxThreadsTargetedInContextStore';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { AssignInboxThreadOptions } from '@/side-panel/pages/assign-ai-chat/components/AssignInboxThreadOptions';
import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';

export const AssignInboxThreadsTargetedInContextStore = () => {
  const contextStoreInstanceId = useAvailableComponentInstanceIdOrThrow(
    SidePanelPageComponentInstanceContext,
  );
  const { assignAiChatThreads } = useAssignAiChatThreads();
  const {
    incrementalFetchAndMutateInboxThreadsTargetedInContextStore,
    isWholeViewTargeted,
  } = useIncrementalFetchAndMutateInboxThreadsTargetedInContextStore({
    contextStoreInstanceId,
  });
  const { closeSidePanelMenu } = useSidePanelMenu();
  const { enqueueToast } = useToast();
  const [isAssigning, setIsAssigning] = useState(false);

  if (!isWholeViewTargeted && !isAssigning) {
    return null;
  }

  const handleAssign = async (assigneeWorkspaceMemberId: string | null) => {
    setIsAssigning(true);

    try {
      await incrementalFetchAndMutateInboxThreadsTargetedInContextStore(
        (threadIds) =>
          assignAiChatThreads({ threadIds, assigneeWorkspaceMemberId }),
      );
    } catch (error) {
      enqueueToast(getToastOptionsFromError({ error }));
    } finally {
      void closeSidePanelMenu();
    }
  };

  return (
    <AssignInboxThreadOptions
      sharedAssigneeId={null}
      hasAssignee
      onAssign={handleAssign}
      disabled={isAssigning}
    />
  );
};
