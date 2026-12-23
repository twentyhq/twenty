import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { isStandaloneRecordFilterEmpty } from '@/object-record/record-filter/utils/isStandaloneRecordFilterEmpty';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useCanPersistViewChanges } from '@/views/hooks/useCanPersistViewChanges';
import { useChangeView } from '@/views/hooks/useChangeView';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { usePersistViewFiltersAndSorts } from '@/views/hooks/usePersistViewFiltersAndSorts';
import { viewsFromObjectMetadataItemFamilySelector } from '@/views/states/selectors/viewsFromObjectMetadataItemFamilySelector';
import { getNumberedViewName } from '@/views/utils/getNumberedViewName';
import { getViewFiltersAndSortsFromRecordIndex } from '@/views/utils/getViewFiltersAndSortsFromRecordIndex';
import { useIsViewEditedInLayoutCustomization } from '@/views/view-draft/hooks/useIsViewEditedInLayoutCustomization';
import { useUpdateViewDraft } from '@/views/view-draft/hooks/useUpdateViewDraft';
import { useCreatePrivateViewCopy } from '@/views/view-settings/hooks/useCreatePrivateViewCopy';
import { useEnterLayoutCustomizationModeOnViews } from '@/views/view-settings/hooks/useEnterLayoutCustomizationModeOnViews';
import { viewSettingsRequestState } from '@/views/view-settings/states/viewSettingsRequestState';

export const useSaveCurrentViewFiltersAndSorts = () => {
  const store = useStore();
  const { recordIndexId } = useRecordIndexContextOrThrow();
  const { currentView } = useGetCurrentViewOnly();
  const { canPersistChanges } = useCanPersistViewChanges();
  const { changeView } = useChangeView();
  const { isViewEditedInLayoutCustomization } =
    useIsViewEditedInLayoutCustomization();
  const { setViewDraftFiltersAndSorts } = useUpdateViewDraft();
  const { persistViewFiltersAndSorts } = usePersistViewFiltersAndSorts();
  const { createPrivateViewCopy } = useCreatePrivateViewCopy({ changeView });
  const { enterLayoutCustomizationModeOnViews } =
    useEnterLayoutCustomizationModeOnViews();

  const saveCurrentViewFilterAndSorts = useCallback(async () => {
    if (!canPersistChanges || !isDefined(currentView)) {
      return;
    }

    const viewId = currentView.id;
    const recordFiltersAtom = currentRecordFiltersComponentState.atomFamily({
      instanceId: recordIndexId,
    });
    const emptyRecordFilters = store
      .get(recordFiltersAtom)
      .filter(isStandaloneRecordFilterEmpty);
    const filtersAndSorts = getViewFiltersAndSortsFromRecordIndex({
      store,
      recordIndexId,
      viewId,
    });

    if (isViewEditedInLayoutCustomization(viewId)) {
      setViewDraftFiltersAndSorts({ viewId, filtersAndSorts });
    } else if (
      !(await persistViewFiltersAndSorts({
        view: currentView,
        filtersAndSorts,
      }))
    ) {
      return;
    }

    store.set(recordFiltersAtom, (recordFilters) =>
      recordFilters.filter(
        (recordFilter) => !emptyRecordFilters.includes(recordFilter),
      ),
    );
  }, [
    canPersistChanges,
    currentView,
    isViewEditedInLayoutCustomization,
    persistViewFiltersAndSorts,
    recordIndexId,
    setViewDraftFiltersAndSorts,
    store,
  ]);

  const saveCurrentViewAsNewView = useCallback(async () => {
    if (!isDefined(currentView)) {
      return;
    }

    await createPrivateViewCopy({
      view: {
        ...currentView,
        ...getViewFiltersAndSortsFromRecordIndex({
          store,
          recordIndexId,
          viewId: currentView.id,
        }),
      },
      name: getNumberedViewName({
        viewName: currentView.name,
        existingViewNames: store
          .get(
            viewsFromObjectMetadataItemFamilySelector.selectorFamily({
              objectMetadataItemId: currentView.objectMetadataId,
            }),
          )
          .map(({ name }) => name),
      }),
    });
  }, [createPrivateViewCopy, currentView, recordIndexId, store]);

  const editCurrentViewWithFiltersAndSorts = useCallback(async () => {
    if (!isDefined(currentView)) {
      return;
    }

    const viewId = currentView.id;
    // Read first: leaving a split view reloads the list with the saved filters
    const filtersAndSorts = getViewFiltersAndSortsFromRecordIndex({
      store,
      recordIndexId,
      viewId,
    });

    if (await enterLayoutCustomizationModeOnViews(viewId)) {
      setViewDraftFiltersAndSorts({ viewId, filtersAndSorts });
      store.set(viewSettingsRequestState.atom, {
        viewId,
        shouldFocusName: false,
      });
    }
  }, [
    currentView,
    enterLayoutCustomizationModeOnViews,
    recordIndexId,
    setViewDraftFiltersAndSorts,
    store,
  ]);

  return {
    saveCurrentViewFilterAndSorts,
    saveCurrentViewAsNewView,
    editCurrentViewWithFiltersAndSorts,
  };
};
