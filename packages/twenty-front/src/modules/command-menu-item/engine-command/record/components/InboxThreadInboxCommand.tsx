import { useExecuteAiChatThreadStatusAction } from '@/ai-chat/threads/hooks/useExecuteAiChatThreadStatusAction';
import { isOnChannelInboxViewComponentSelector } from '@/ai-chat/threads/states/selectors/isOnChannelInboxViewComponentSelector';
import { HeadlessEngineCommandWrapperEffect } from '@/command-menu-item/engine-command/components/HeadlessEngineCommandWrapperEffect';
import { useHeadlessCommandContextApi } from '@/command-menu-item/engine-command/hooks/useHeadlessCommandContextApi';
import { useLazyFetchAllRecords } from '@/object-record/hooks/useLazyFetchAllRecords';
import { PLACEHOLDER_RECORD_INDEX_ID } from '@/object-record/record-index/constants/PlaceholderRecordIndexId';
import { useResetRecordSelection } from '@/object-record/record-selection/hooks/useResetRecordSelection';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { type AgentChatInboxAction } from '~/generated-metadata/graphql';

type InboxThreadInboxCommandProps = {
  action: AgentChatInboxAction | 'assign';
};

export const InboxThreadInboxCommand = ({
  action,
}: InboxThreadInboxCommandProps) => {
  const {
    contextStoreInstanceId,
    selectedRecords,
    targetedRecordsRule,
    graphqlFilter,
    recordIndexId,
  } = useHeadlessCommandContextApi();

  const isInChannel = useAtomComponentSelectorValue(
    isOnChannelInboxViewComponentSelector,
    contextStoreInstanceId,
  );

  const { executeAiChatThreadStatusAction } =
    useExecuteAiChatThreadStatusAction();

  const { resetRecordSelection } = useResetRecordSelection(
    recordIndexId ?? PLACEHOLDER_RECORD_INDEX_ID,
  );

  const { fetchAllRecords: fetchAllThreadsMatchingView } =
    useLazyFetchAllRecords({
      objectNameSingular: StandardObjectNameSingular.AgentChatThread,
      filter: graphqlFilter ?? undefined,
      limit: QUERY_MAX_RECORDS,
      maximumRequests: Number.POSITIVE_INFINITY,
      recordGqlFields: { id: true },
      fetchPolicy: 'network-only',
    });

  const isSelectAll = targetedRecordsRule.mode === 'exclusion';

  const getTargetedThreadIds = async () => {
    if (!isSelectAll) {
      return selectedRecords.map(({ id }) => id);
    }

    const threadsMatchingView = await fetchAllThreadsMatchingView();

    return threadsMatchingView.map(({ id }) => id);
  };

  const handleExecute = async () => {
    const threadIds = await getTargetedThreadIds();

    if (isSelectAll) {
      resetRecordSelection();
    }

    await executeAiChatThreadStatusAction({ threadIds, action, isInChannel });
  };

  return <HeadlessEngineCommandWrapperEffect execute={handleExecute} />;
};
