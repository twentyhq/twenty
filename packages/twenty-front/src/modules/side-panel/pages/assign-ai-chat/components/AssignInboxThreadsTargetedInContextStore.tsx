import { useApolloClient } from '@apollo/client/react';
import { plural } from '@lingui/core/macro';
import { useState } from 'react';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { useIncrementalFetchAndMutateInboxThreadsTargetedInContextStore } from '@/inbox/hooks/useIncrementalFetchAndMutateInboxThreadsTargetedInContextStore';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { AssignInboxThreadOptions } from '@/side-panel/pages/assign-ai-chat/components/AssignInboxThreadOptions';
import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { AssignInboxThreadsDocument } from '~/generated-metadata/graphql';

export const AssignInboxThreadsTargetedInContextStore = () => {
  const contextStoreInstanceId = useAvailableComponentInstanceIdOrThrow(
    SidePanelPageComponentInstanceContext,
  );
  const apolloClient = useApolloClient();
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

    let skippedInboxThreadCount = 0;

    try {
      await incrementalFetchAndMutateInboxThreadsTargetedInContextStore(
        async (threadIds) => {
          const { data } = await apolloClient.mutate({
            mutation: AssignInboxThreadsDocument,
            variables: { threadIds, assigneeWorkspaceMemberId },
          });

          assertIsDefinedOrThrow(data);

          skippedInboxThreadCount += data.assignAgentChatThreads;
        },
      );

      if (skippedInboxThreadCount > 0) {
        enqueueToast({
          status: 'warning',
          children: plural(skippedInboxThreadCount, {
            one: '# chat could not be assigned',
            other: '# chats could not be assigned',
          }),
        });
      }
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
