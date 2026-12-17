import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { type FlatViewFilter } from '@/metadata-store/types/FlatViewFilter';
import { currentRecordFilterGroupsComponentState } from '@/object-record/record-filter-group/states/currentRecordFilterGroupsComponentState';
import { useRecordIndexContextOrUndefined } from '@/object-record/record-index/contexts/RecordIndexContext';
import { getEditableRecordFilters } from '@/object-record/record-filter/utils/getEditableRecordFilters';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { usePerformViewFilterApiPersist } from '@/views/hooks/internal/usePerformViewFilterApiPersist';
import { usePerformViewFilterGroupApiPersist } from '@/views/hooks/internal/usePerformViewFilterGroupApiPersist';
import { useCanPersistViewChanges } from '@/views/hooks/useCanPersistViewChanges';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { getViewFilterGroupsToCreate } from '@/views/utils/getViewFilterGroupsToCreate';
import { getViewFilterGroupsToDelete } from '@/views/utils/getViewFilterGroupsToDelete';
import { getViewFilterGroupsToUpdate } from '@/views/utils/getViewFilterGroupsToUpdate';
import { getViewFiltersToCreate } from '@/views/utils/getViewFiltersToCreate';
import { getViewFiltersToDelete } from '@/views/utils/getViewFiltersToDelete';
import { getViewFiltersToUpdate } from '@/views/utils/getViewFiltersToUpdate';
import { mapRecordFilterGroupToViewFilterGroup } from '@/views/utils/mapRecordFilterGroupToViewFilterGroup';
import { mapRecordFilterToViewFilter } from '@/views/utils/mapRecordFilterToViewFilter';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

export const useSaveRecordFiltersAndGroupFiltersToViewFiltersAndGroupFilters =
  () => {
    const { canPersistChanges } = useCanPersistViewChanges();
    const { currentView } = useGetCurrentViewOnly();
    const viewScopeAtom = useRecordIndexContextOrUndefined()?.viewScopeAtom;

    const store = useStore();

    const {
      performViewFilterGroupApiCreate,
      performViewFilterGroupApiUpdate,
      performViewFilterGroupApiDestroy,
    } = usePerformViewFilterGroupApiPersist();

    const {
      performViewFilterApiCreate,
      performViewFilterApiUpdate,
      performViewFilterApiDestroy,
    } = usePerformViewFilterApiPersist();

    const currentRecordFilterGroupsCallbackState =
      useAtomComponentStateCallbackState(
        currentRecordFilterGroupsComponentState,
      );

    const currentRecordFiltersCallbackState =
      useAtomComponentStateCallbackState(currentRecordFiltersComponentState);

    const saveRecordFiltersAndGroupFiltersToViewFiltersAndGroupFilters =
      useCallback(async () => {
        if (!canPersistChanges || !isDefined(currentView)) {
          return;
        }

        const scope = isDefined(viewScopeAtom)
          ? store.get(viewScopeAtom)
          : undefined;

        if (
          isDefined(viewScopeAtom) &&
          scope?.currentView.id !== currentView.id
        ) {
          return;
        }

        const currentViewFilterGroups = currentView.viewFilterGroups ?? [];
        const currentRecordFilterGroups = store.get(
          currentRecordFilterGroupsCallbackState,
        );

        const currentViewFilters = currentView.viewFilters ?? [];
        const currentRecordFilters = store.get(
          currentRecordFiltersCallbackState,
        );

        const {
          recordFilters: editableFilters,
          recordFilterGroups: editableGroups,
        } = getEditableRecordFilters({
          recordFilters: currentRecordFilters,
          recordFilterGroups: currentRecordFilterGroups,
          reservedFieldMetadataId: scope?.reservedFieldMetadataId,
        });

        const newViewFilterGroups = currentRecordFilterGroups.map(
          (recordFilterGroup) =>
            mapRecordFilterGroupToViewFilterGroup({
              recordFilterGroup,
              view: currentView,
            }),
        );

        const viewFilterGroupsToCreate = getViewFilterGroupsToCreate(
          currentViewFilterGroups,
          newViewFilterGroups,
        ).filter((group) => editableGroups.some(({ id }) => id === group.id));

        const viewFilterGroupsToDelete = getViewFilterGroupsToDelete(
          currentViewFilterGroups,
          newViewFilterGroups,
        );

        const viewFilterGroupsToUpdate = getViewFilterGroupsToUpdate(
          currentViewFilterGroups,
          newViewFilterGroups,
        );

        const viewFilterGroupIdsToDestroy = viewFilterGroupsToDelete.map(
          (viewFilterGroup) => viewFilterGroup.id,
        );

        const createFilterGroupResult = await performViewFilterGroupApiCreate(
          viewFilterGroupsToCreate,
          currentView,
        );
        if (createFilterGroupResult.status === 'failed') {
          return;
        }

        const updateFilterGroupResult = await performViewFilterGroupApiUpdate(
          viewFilterGroupsToUpdate,
        );
        if (updateFilterGroupResult.status === 'failed') {
          return;
        }

        const newViewFilters = editableFilters.map(mapRecordFilterToViewFilter);

        const viewFiltersToCreate = getViewFiltersToCreate(
          currentViewFilters,
          newViewFilters,
        );

        const viewFiltersToDelete = getViewFiltersToDelete(
          currentViewFilters,
          currentRecordFilters,
        ).filter(
          (viewFilter) =>
            !isDefined(viewFilter.viewFilterGroupId) ||
            !viewFilterGroupIdsToDestroy.includes(viewFilter.viewFilterGroupId),
        );

        const viewFiltersToUpdate = getViewFiltersToUpdate(
          currentViewFilters,
          newViewFilters,
        );

        const createViewFilterInputs = viewFiltersToCreate.map(
          (viewFilter) => ({
            input: {
              id: viewFilter.id,
              fieldMetadataId: viewFilter.fieldMetadataId,
              viewId: currentView.id,
              value: viewFilter.value,
              operand: viewFilter.operand,
              viewFilterGroupId: viewFilter.viewFilterGroupId,
              positionInViewFilterGroup: viewFilter.positionInViewFilterGroup,
              subFieldName: viewFilter.subFieldName ?? null,
              relationTargetFieldMetadataId:
                viewFilter.relationTargetFieldMetadataId ?? null,
            },
          }),
        );

        const updateViewFilterInputs = viewFiltersToUpdate.map(
          (viewFilter) => ({
            input: {
              id: viewFilter.id,
              update: {
                value: viewFilter.value,
                operand: viewFilter.operand,
                positionInViewFilterGroup: viewFilter.positionInViewFilterGroup,
                viewFilterGroupId: viewFilter.viewFilterGroupId,
                subFieldName: viewFilter.subFieldName ?? null,
                relationTargetFieldMetadataId:
                  viewFilter.relationTargetFieldMetadataId ?? null,
              },
            },
          }),
        );

        const destroyViewFilterInputs = viewFiltersToDelete.map(
          (viewFilter) => ({
            input: {
              id: viewFilter.id,
            },
          }),
        );

        const createResult = await performViewFilterApiCreate(
          createViewFilterInputs,
        );
        if (createResult.status === 'failed') {
          return;
        }

        const updateResult = await performViewFilterApiUpdate(
          updateViewFilterInputs,
        );
        if (updateResult.status === 'failed') {
          return;
        }

        const deleteResult = await performViewFilterApiDestroy(
          destroyViewFilterInputs,
        );
        if (deleteResult.status === 'failed') {
          return;
        }

        const destroyFilterGroupResult = await performViewFilterGroupApiDestroy(
          viewFilterGroupIdsToDestroy,
        );
        if (destroyFilterGroupResult.status === 'failed') {
          return;
        }

        // Mirror the DB cascade: remove cascade-deleted viewFilters from the store
        if (viewFilterGroupIdsToDestroy.length > 0) {
          const destroyedIdsSet = new Set(viewFilterGroupIdsToDestroy);

          store.set(metadataStoreState.atomFamily('viewFilters'), (prev) => ({
            ...prev,
            current: (prev.current as FlatViewFilter[]).filter(
              (viewFilter) =>
                !isDefined(viewFilter.viewFilterGroupId) ||
                !destroyedIdsSet.has(viewFilter.viewFilterGroupId),
            ),
          }));
        }
      }, [
        canPersistChanges,
        currentView,
        viewScopeAtom,
        store,
        currentRecordFilterGroupsCallbackState,
        currentRecordFiltersCallbackState,
        performViewFilterGroupApiCreate,
        performViewFilterGroupApiUpdate,
        performViewFilterGroupApiDestroy,
        performViewFilterApiCreate,
        performViewFilterApiUpdate,
        performViewFilterApiDestroy,
      ]);

    return {
      saveRecordFiltersAndGroupFiltersToViewFiltersAndGroupFilters,
    };
  };
