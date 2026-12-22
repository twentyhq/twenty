import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { type FlatViewFilter } from '@/metadata-store/types/FlatViewFilter';
import { usePerformViewApiUpdate } from '@/views/hooks/internal/usePerformViewApiUpdate';
import { usePerformViewFilterApiPersist } from '@/views/hooks/internal/usePerformViewFilterApiPersist';
import { usePerformViewFilterGroupApiPersist } from '@/views/hooks/internal/usePerformViewFilterGroupApiPersist';
import { usePerformViewSortApiPersist } from '@/views/hooks/internal/usePerformViewSortApiPersist';
import { type View } from '@/views/types/View';
import { type ViewFiltersAndSorts } from '@/views/types/ViewFiltersAndSorts';
import { computeViewFiltersAndSortsChanges } from '@/views/utils/computeViewFiltersAndSortsChanges';
import { mapViewSortToCreateViewSortMutationVariables } from '@/views/utils/mapViewSortToCreateViewSortMutationVariables';

export const usePersistViewFiltersAndSorts = () => {
  const store = useStore();
  const { performViewApiUpdate } = usePerformViewApiUpdate();
  const {
    performViewSortApiCreate,
    performViewSortApiUpdate,
    performViewSortApiDestroy,
  } = usePerformViewSortApiPersist();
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

  const persistViewFiltersAndSorts = useCallback(
    async ({
      view,
      filtersAndSorts,
    }: {
      view: View;
      filtersAndSorts: ViewFiltersAndSorts;
    }): Promise<boolean> => {
      const {
        viewSortsToCreate,
        viewSortsToUpdate,
        viewSortsToDelete,
        viewFilterGroupsToCreate,
        viewFilterGroupsToUpdate,
        viewFilterGroupIdsToDelete,
        viewFiltersToCreate,
        viewFiltersToUpdate,
        viewFiltersToDelete,
        isAnyFieldFilterValueChanged,
      } = computeViewFiltersAndSortsChanges({
        savedFiltersAndSorts: view,
        filtersAndSorts,
      });

      const saveSteps = [
        () =>
          performViewSortApiCreate(
            viewSortsToCreate.map((viewSort) =>
              mapViewSortToCreateViewSortMutationVariables({
                viewSort,
                viewId: view.id,
              }),
            ),
          ),
        () =>
          performViewSortApiUpdate(
            viewSortsToUpdate.map((viewSort) => ({
              input: {
                id: viewSort.id,
                update: {
                  direction: viewSort.direction,
                  subFieldName: viewSort.subFieldName ?? null,
                  relationTargetFieldMetadataId:
                    viewSort.relationTargetFieldMetadataId ?? null,
                },
              },
            })),
          ),
        () =>
          performViewSortApiDestroy(
            viewSortsToDelete.map(({ id }) => ({ input: { id } })),
          ),
        () => performViewFilterGroupApiCreate(viewFilterGroupsToCreate, view),
        () => performViewFilterGroupApiUpdate(viewFilterGroupsToUpdate),
        () =>
          performViewFilterApiCreate(
            viewFiltersToCreate.map((viewFilter) => ({
              input: {
                id: viewFilter.id,
                fieldMetadataId: viewFilter.fieldMetadataId,
                viewId: view.id,
                value: viewFilter.value,
                operand: viewFilter.operand,
                viewFilterGroupId: viewFilter.viewFilterGroupId,
                positionInViewFilterGroup: viewFilter.positionInViewFilterGroup,
                subFieldName: viewFilter.subFieldName ?? null,
                relationTargetFieldMetadataId:
                  viewFilter.relationTargetFieldMetadataId ?? null,
              },
            })),
          ),
        () =>
          performViewFilterApiUpdate(
            viewFiltersToUpdate.map((viewFilter) => ({
              input: {
                id: viewFilter.id,
                update: {
                  fieldMetadataId: viewFilter.fieldMetadataId,
                  value: viewFilter.value,
                  operand: viewFilter.operand,
                  positionInViewFilterGroup:
                    viewFilter.positionInViewFilterGroup,
                  viewFilterGroupId: viewFilter.viewFilterGroupId,
                  subFieldName: viewFilter.subFieldName ?? null,
                  relationTargetFieldMetadataId:
                    viewFilter.relationTargetFieldMetadataId ?? null,
                },
              },
            })),
          ),
        () =>
          performViewFilterApiDestroy(
            viewFiltersToDelete.map(({ id }) => ({ input: { id } })),
          ),
        () => performViewFilterGroupApiDestroy(viewFilterGroupIdsToDelete),
      ];

      for (const saveStep of saveSteps) {
        const { status } = await saveStep();

        if (status === 'failed') {
          return false;
        }
      }

      // Mirror the DB cascade: remove cascade-deleted viewFilters from the store
      if (viewFilterGroupIdsToDelete.length > 0) {
        store.set(metadataStoreState.atomFamily('viewFilters'), (prev) => ({
          ...prev,
          current: (prev.current as FlatViewFilter[]).filter(
            ({ viewFilterGroupId }) =>
              !isDefined(viewFilterGroupId) ||
              !viewFilterGroupIdsToDelete.includes(viewFilterGroupId),
          ),
        }));
      }

      if (!isAnyFieldFilterValueChanged) {
        return true;
      }

      const { status } = await performViewApiUpdate({
        id: view.id,
        input: {
          anyFieldFilterValue: filtersAndSorts.anyFieldFilterValue ?? '',
        },
      });

      return status !== 'failed';
    },
    [
      store,
      performViewApiUpdate,
      performViewSortApiCreate,
      performViewSortApiUpdate,
      performViewSortApiDestroy,
      performViewFilterGroupApiCreate,
      performViewFilterGroupApiUpdate,
      performViewFilterGroupApiDestroy,
      performViewFilterApiCreate,
      performViewFilterApiUpdate,
      performViewFilterApiDestroy,
    ],
  );

  return { persistViewFiltersAndSorts };
};
