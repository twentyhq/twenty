import { type Store } from 'jotai/vanilla/store';
import { isDefined, isWidgetViewType } from 'twenty-shared/utils';

import { type ContextStoreRecordShowParentView } from '@/context-store/types/ContextStoreRecordShowParentView';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { currentRecordFilterGroupsComponentState } from '@/object-record/record-filter-group/states/currentRecordFilterGroupsComponentState';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { currentRecordSortsComponentState } from '@/object-record/record-sort/states/currentRecordSortsComponentState';
import { viewFromViewIdFamilySelector } from '@/views/states/selectors/viewFromViewIdFamilySelector';

export const buildRecordShowParentView = ({
  store,
  recordIndexId,
  objectMetadataItem,
  currentViewId,
  isSingleView,
}: {
  store: Store;
  recordIndexId: string;
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'id' | 'nameSingular'>;
  currentViewId: string | null | undefined;
  isSingleView: boolean;
}): ContextStoreRecordShowParentView => {
  const currentView = isDefined(currentViewId)
    ? store.get(
        viewFromViewIdFamilySelector.selectorFamily({ viewId: currentViewId }),
      )
    : undefined;
  const isCurrentViewAnIndexViewOfObject =
    isDefined(currentView) &&
    currentView.objectMetadataId === objectMetadataItem.id &&
    !isWidgetViewType(currentView.type);

  return {
    parentViewId: isCurrentViewAnIndexViewOfObject ? currentView.id : undefined,
    isParentSingleView: isCurrentViewAnIndexViewOfObject && isSingleView,
    parentViewComponentId: recordIndexId,
    parentViewObjectNameSingular: objectMetadataItem.nameSingular,
    parentViewFilterGroups: store.get(
      currentRecordFilterGroupsComponentState.atomFamily({
        instanceId: recordIndexId,
      }),
    ),
    parentViewFilters: store.get(
      currentRecordFiltersComponentState.atomFamily({
        instanceId: recordIndexId,
      }),
    ),
    parentViewSorts: store.get(
      currentRecordSortsComponentState.atomFamily({
        instanceId: recordIndexId,
      }),
    ),
  };
};
