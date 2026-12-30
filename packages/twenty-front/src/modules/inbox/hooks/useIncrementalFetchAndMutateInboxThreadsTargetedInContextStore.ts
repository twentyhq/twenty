import {
  type RecordGqlOperationFilter,
  StandardObjectNameSingular,
} from 'twenty-shared/types';

import { useIncrementalFetchAndMutateInboxThreads } from '@/ai-chat/threads/hooks/useIncrementalFetchAndMutateInboxThreads';
import { contextStoreAnyFieldFilterValueComponentState } from '@/context-store/states/contextStoreAnyFieldFilterValueComponentState';
import { contextStoreFilterGroupsComponentState } from '@/context-store/states/contextStoreFilterGroupsComponentState';
import { contextStoreFiltersComponentState } from '@/context-store/states/contextStoreFiltersComponentState';
import { contextStoreTargetedRecordsRuleComponentState } from '@/context-store/states/contextStoreTargetedRecordsRuleComponentState';
import { computeContextStoreFilters } from '@/context-store/utils/computeContextStoreFilters';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { flattenedFieldMetadataItemsSelector } from '@/object-metadata/states/flattenedFieldMetadataItemsSelector';
import { useFilterValueDependencies } from '@/object-record/record-filter/hooks/useFilterValueDependencies';
import { recordIndexIdFromContextStoreComponentSelector } from '@/object-record/record-index/states/selectors/recordIndexIdFromContextStoreComponentSelector';
import { useResetRecordSelection } from '@/object-record/record-selection/hooks/useResetRecordSelection';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useCurrentViewPresetFilterAsRecordGqlOperationFilter } from '@/views/hooks/useCurrentViewPresetFilterAsRecordGqlOperationFilter';

const NO_MATCH_FILTER: RecordGqlOperationFilter = { id: { in: [] } };

export const useIncrementalFetchAndMutateInboxThreadsTargetedInContextStore = ({
  contextStoreInstanceId,
}: {
  contextStoreInstanceId: string;
}) => {
  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular: StandardObjectNameSingular.InboxThread,
  });

  const contextStoreTargetedRecordsRule = useAtomComponentStateValue(
    contextStoreTargetedRecordsRuleComponentState,
    contextStoreInstanceId,
  );

  const contextStoreFilters = useAtomComponentStateValue(
    contextStoreFiltersComponentState,
    contextStoreInstanceId,
  );

  const contextStoreFilterGroups = useAtomComponentStateValue(
    contextStoreFilterGroupsComponentState,
    contextStoreInstanceId,
  );

  const contextStoreAnyFieldFilterValue = useAtomComponentStateValue(
    contextStoreAnyFieldFilterValueComponentState,
    contextStoreInstanceId,
  );

  const { filterValueDependencies } = useFilterValueDependencies();

  const flattenedFieldMetadataItems = useAtomStateValue(
    flattenedFieldMetadataItemsSelector,
  );

  const currentViewPresetFilterAsRecordGqlOperationFilter =
    useCurrentViewPresetFilterAsRecordGqlOperationFilter(
      contextStoreInstanceId,
    );

  const targetedInboxThreadsFilter = computeContextStoreFilters({
    contextStoreTargetedRecordsRule,
    contextStoreFilters,
    contextStoreFilterGroups,
    objectMetadataItem,
    fieldMetadataItems: flattenedFieldMetadataItems,
    filterValueDependencies,
    contextStoreAnyFieldFilterValue,
    currentViewPresetFilterAsRecordGqlOperationFilter,
  });

  const recordIndexId = useAtomComponentSelectorValue(
    recordIndexIdFromContextStoreComponentSelector,
    contextStoreInstanceId,
  );

  const { resetRecordSelection } = useResetRecordSelection(recordIndexId);

  const { incrementalFetchAndMutateInboxThreads } =
    useIncrementalFetchAndMutateInboxThreads({
      filter: targetedInboxThreadsFilter ?? NO_MATCH_FILTER,
    });

  const incrementalFetchAndMutateInboxThreadsTargetedInContextStore = async (
    mutateInboxThreads: (threadIds: string[]) => Promise<void>,
  ) => {
    try {
      await incrementalFetchAndMutateInboxThreads(mutateInboxThreads);
    } finally {
      resetRecordSelection();
    }
  };

  return {
    incrementalFetchAndMutateInboxThreadsTargetedInContextStore,
    isWholeViewTargeted: contextStoreTargetedRecordsRule.mode === 'exclusion',
  };
};
