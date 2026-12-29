import { type RecordGqlOperationFilter } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { useExecuteAiChatThreadStatusAction } from '@/ai-chat/threads/hooks/useExecuteAiChatThreadStatusAction';
import { useIncrementalUpdateInboxThreadStatus } from '@/ai-chat/threads/hooks/useIncrementalUpdateInboxThreadStatus';
import { HeadlessEngineCommandWrapperEffect } from '@/command-menu-item/engine-command/components/HeadlessEngineCommandWrapperEffect';
import { useHeadlessCommandContextApi } from '@/command-menu-item/engine-command/hooks/useHeadlessCommandContextApi';
import { channelInboxViewThreadScopeComponentSelector } from '@/inbox/states/selectors/channelInboxViewThreadScopeComponentSelector';
import { PLACEHOLDER_RECORD_INDEX_ID } from '@/object-record/record-index/constants/PlaceholderRecordIndexId';
import { useResetRecordSelection } from '@/object-record/record-selection/hooks/useResetRecordSelection';
import { useOpenAssignAiChatInSidePanel } from '@/side-panel/hooks/useOpenAssignAiChatInSidePanel';
import { useOpenSnoozeAiChatInSidePanel } from '@/side-panel/hooks/useOpenSnoozeAiChatInSidePanel';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { AgentChatInboxAction } from '~/generated-metadata/graphql';

type InboxThreadInboxCommandProps = {
  action: AgentChatInboxAction | 'assign';
};

export const InboxThreadInboxCommand = ({
  action,
}: InboxThreadInboxCommandProps) => {
  const {
    contextStoreInstanceId,
    recordIndexId,
    targetedRecordsRule,
    selectedRecords,
    graphqlFilter,
  } = useHeadlessCommandContextApi();

  const channelViewThreadScope = useAtomComponentSelectorValue(
    channelInboxViewThreadScopeComponentSelector,
    contextStoreInstanceId,
  );
  const isOnChannelInboxView = isDefined(channelViewThreadScope);

  const { executeAiChatThreadStatusAction } =
    useExecuteAiChatThreadStatusAction();

  const noMatchFilter: RecordGqlOperationFilter = { id: { in: [] } };

  const { incrementalUpdateInboxThreadStatus } =
    useIncrementalUpdateInboxThreadStatus({
      filter: graphqlFilter ?? noMatchFilter,
    });

  const { resetRecordSelection } = useResetRecordSelection(
    recordIndexId ?? PLACEHOLDER_RECORD_INDEX_ID,
  );

  const { openSnoozeInboxThreadsTargetedInContextStoreInSidePanel } =
    useOpenSnoozeAiChatInSidePanel();

  const { openAssignInboxThreadsTargetedInContextStoreInSidePanel } =
    useOpenAssignAiChatInSidePanel();

  const handleExecute = async () => {
    if (targetedRecordsRule.mode === 'selection') {
      await executeAiChatThreadStatusAction({
        threadIds: selectedRecords.map(({ id }) => id),
        action,
        isInChannel: isOnChannelInboxView,
      });

      return;
    }

    if (!isDefined(graphqlFilter)) {
      return;
    }

    if (action === 'assign') {
      openAssignInboxThreadsTargetedInContextStoreInSidePanel({
        contextStoreInstanceId,
      });

      return;
    }

    if (action === AgentChatInboxAction.SNOOZE) {
      openSnoozeInboxThreadsTargetedInContextStoreInSidePanel({
        contextStoreInstanceId,
        isInChannel: isOnChannelInboxView,
      });

      return;
    }

    if (isDefined(recordIndexId)) {
      resetRecordSelection();
    }

    await incrementalUpdateInboxThreadStatus({
      action,
      isInChannel: isOnChannelInboxView,
    });
  };

  return <HeadlessEngineCommandWrapperEffect execute={handleExecute} />;
};
