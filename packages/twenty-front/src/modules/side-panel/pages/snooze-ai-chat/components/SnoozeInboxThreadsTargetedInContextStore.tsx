import { useState } from 'react';
import { useToast } from 'twenty-ui/components/feedback';

import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { useIncrementalFetchAndMutateInboxThreadsTargetedInContextStore } from '@/inbox/hooks/useIncrementalFetchAndMutateInboxThreadsTargetedInContextStore';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { SnoozeInboxThreadOptions } from '@/side-panel/pages/snooze-ai-chat/components/SnoozeInboxThreadOptions';
import { useSnoozeAiChatThreads } from '@/side-panel/pages/snooze-ai-chat/hooks/useSnoozeAiChatThreads';
import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';

export const SnoozeInboxThreadsTargetedInContextStore = () => {
  const contextStoreInstanceId = useAvailableComponentInstanceIdOrThrow(
    SidePanelPageComponentInstanceContext,
  );
  const { snoozeAiChatThreads } = useSnoozeAiChatThreads();
  const {
    incrementalFetchAndMutateInboxThreadsTargetedInContextStore,
    isWholeViewTargeted,
  } = useIncrementalFetchAndMutateInboxThreadsTargetedInContextStore({
    contextStoreInstanceId,
  });
  const { closeSidePanelMenu } = useSidePanelMenu();
  const { enqueueToast } = useToast();
  const [isSnoozing, setIsSnoozing] = useState(false);

  if (!isWholeViewTargeted && !isSnoozing) {
    return null;
  }

  const handleSnooze = async (snoozedUntil: Date) => {
    setIsSnoozing(true);

    try {
      await incrementalFetchAndMutateInboxThreadsTargetedInContextStore(
        (threadIds) => snoozeAiChatThreads({ threadIds, snoozedUntil }),
      );
    } catch (error) {
      enqueueToast(getToastOptionsFromError({ error }));
    } finally {
      void closeSidePanelMenu();
    }
  };

  return (
    <SnoozeInboxThreadOptions onSnooze={handleSnooze} disabled={isSnoozing} />
  );
};
