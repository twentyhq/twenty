import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { currentRecordFilterGroupsComponentState } from '@/object-record/record-filter-group/states/currentRecordFilterGroupsComponentState';
import { anyFieldFilterValueComponentState } from '@/object-record/record-filter/states/anyFieldFilterValueComponentState';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { isRecordFilterConsideredEmpty } from '@/object-record/record-filter/utils/isRecordFilterConsideredEmpty';
import { currentRecordSortsComponentState } from '@/object-record/record-sort/states/currentRecordSortsComponentState';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useCanPersistViewChanges } from '@/views/hooks/useCanPersistViewChanges';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { usePersistViewFiltersAndSorts } from '@/views/hooks/usePersistViewFiltersAndSorts';
import { type View } from '@/views/types/View';
import { type ViewFiltersAndSorts } from '@/views/types/ViewFiltersAndSorts';
import { mapRecordFilterGroupToViewFilterGroup } from '@/views/utils/mapRecordFilterGroupToViewFilterGroup';
import { mapRecordFilterToViewFilter } from '@/views/utils/mapRecordFilterToViewFilter';
import { mapRecordSortToViewSort } from '@/views/utils/mapRecordSortToViewSort';
import { useGetViewPersistTarget } from '@/views/view-draft/hooks/useGetViewPersistTarget';
import { useUpdateViewDraft } from '@/views/view-draft/hooks/useUpdateViewDraft';
import { useEnterLayoutCustomizationModeOnViews } from '@/views/view-settings/hooks/useEnterLayoutCustomizationModeOnViews';

export const useSaveCurrentViewFiltersAndSorts = () => {
  const store = useStore();
  const { currentView } = useGetCurrentViewOnly();
  const { canPersistChanges } = useCanPersistViewChanges();
  const { getViewPersistTarget } = useGetViewPersistTarget();
  const { setViewDraftFiltersAndSorts } = useUpdateViewDraft();
  const { persistViewFiltersAndSorts } = usePersistViewFiltersAndSorts();
  const { enterLayoutCustomizationModeOnViews } =
    useEnterLayoutCustomizationModeOnViews();

  const currentRecordFiltersCallbackState = useAtomComponentStateCallbackState(
    currentRecordFiltersComponentState,
  );
  const currentRecordFilterGroupsCallbackState =
    useAtomComponentStateCallbackState(currentRecordFilterGroupsComponentState);
  const currentRecordSortsCallbackState = useAtomComponentStateCallbackState(
    currentRecordSortsComponentState,
  );
  const anyFieldFilterValueCallbackState = useAtomComponentStateCallbackState(
    anyFieldFilterValueComponentState,
  );

  const getEmptyRecordFilters = useCallback(
    () =>
      store
        .get(currentRecordFiltersCallbackState)
        .filter(
          (recordFilter) =>
            !isDefined(recordFilter.recordFilterGroupId) &&
            isRecordFilterConsideredEmpty(recordFilter),
        ),
    [store, currentRecordFiltersCallbackState],
  );

  const getCurrentFiltersAndSorts = useCallback(
    (view: View, emptyRecordFilters: RecordFilter[]): ViewFiltersAndSorts => ({
      viewFilters: store
        .get(currentRecordFiltersCallbackState)
        .filter((recordFilter) => !emptyRecordFilters.includes(recordFilter))
        .map(mapRecordFilterToViewFilter),
      viewFilterGroups: store
        .get(currentRecordFilterGroupsCallbackState)
        .map((recordFilterGroup) =>
          mapRecordFilterGroupToViewFilterGroup({ recordFilterGroup, view }),
        ),
      viewSorts: store
        .get(currentRecordSortsCallbackState)
        .map(mapRecordSortToViewSort),
      anyFieldFilterValue: store.get(anyFieldFilterValueCallbackState),
    }),
    [
      store,
      currentRecordFiltersCallbackState,
      currentRecordFilterGroupsCallbackState,
      currentRecordSortsCallbackState,
      anyFieldFilterValueCallbackState,
    ],
  );

  const saveCurrentViewFilterAndSorts = useCallback(async () => {
    if (!canPersistChanges || !isDefined(currentView)) {
      return;
    }

    const emptyRecordFilters = getEmptyRecordFilters();
    const filtersAndSorts = getCurrentFiltersAndSorts(
      currentView,
      emptyRecordFilters,
    );

    if (getViewPersistTarget(currentView.id).target === 'viewDraft') {
      setViewDraftFiltersAndSorts({ viewId: currentView.id, filtersAndSorts });
    } else if (
      !(await persistViewFiltersAndSorts({
        view: currentView,
        filtersAndSorts,
      }))
    ) {
      return;
    }

    store.set(currentRecordFiltersCallbackState, (recordFilters) =>
      recordFilters.filter(
        (recordFilter) => !emptyRecordFilters.includes(recordFilter),
      ),
    );
  }, [
    canPersistChanges,
    currentRecordFiltersCallbackState,
    currentView,
    getCurrentFiltersAndSorts,
    getEmptyRecordFilters,
    getViewPersistTarget,
    persistViewFiltersAndSorts,
    setViewDraftFiltersAndSorts,
    store,
  ]);

  const editCurrentViewWithFiltersAndSorts = useCallback(async () => {
    if (!isDefined(currentView)) {
      return;
    }

    // Read first: leaving a split view reloads the list with the saved filters
    const filtersAndSorts = getCurrentFiltersAndSorts(
      currentView,
      getEmptyRecordFilters(),
    );

    if (await enterLayoutCustomizationModeOnViews(currentView.id)) {
      setViewDraftFiltersAndSorts({ viewId: currentView.id, filtersAndSorts });
    }
  }, [
    currentView,
    enterLayoutCustomizationModeOnViews,
    getCurrentFiltersAndSorts,
    getEmptyRecordFilters,
    setViewDraftFiltersAndSorts,
  ]);

  return {
    saveCurrentViewFilterAndSorts,
    editCurrentViewWithFiltersAndSorts,
  };
};
