import { currentRecordFilterGroupsComponentState } from '@/object-record/record-filter-group/states/currentRecordFilterGroupsComponentState';
import { anyFieldFilterValueComponentState } from '@/object-record/record-filter/states/anyFieldFilterValueComponentState';
import { getEditableRecordFilters } from '@/object-record/record-filter/utils/getEditableRecordFilters';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { currentRecordSortsComponentState } from '@/object-record/record-sort/states/currentRecordSortsComponentState';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { usePerformViewApiPersist } from '@/views/hooks/internal/usePerformViewApiPersist';
import { usePerformViewFieldApiPersist } from '@/views/hooks/internal/usePerformViewFieldApiPersist';
import { usePerformViewFilterApiPersist } from '@/views/hooks/internal/usePerformViewFilterApiPersist';
import { usePerformViewFilterGroupApiPersist } from '@/views/hooks/internal/usePerformViewFilterGroupApiPersist';
import { usePerformViewSortApiPersist } from '@/views/hooks/internal/usePerformViewSortApiPersist';
import { useGetCurrentViewSnapshot } from '@/views/hooks/useGetCurrentViewSnapshot';
import { type GraphQLView } from '@/views/types/GraphQLView';
import { ViewType } from '@/views/types/ViewType';
import { isRecordFieldSupportedByViewType } from '@/object-record/record-field/utils/isRecordFieldSupportedByViewType';
import { duplicateViewFiltersAndViewFilterGroups } from '@/views/utils/duplicateViewFiltersAndViewFilterGroups';
import { getNewViewDefaultViewSorts } from '@/views/utils/getNewViewDefaultViewSorts';
import { mapRecordFilterGroupToViewFilterGroup } from '@/views/utils/mapRecordFilterGroupToViewFilterGroup';
import { mapRecordFilterToViewFilter } from '@/views/utils/mapRecordFilterToViewFilter';
import { mapRecordSortToViewSort } from '@/views/utils/mapRecordSortToViewSort';
import { mapViewSortToCreateViewSortMutationVariables } from '@/views/utils/mapViewSortToCreateViewSortMutationVariables';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import { v7 } from 'uuid';
import { ViewCalendarLayout } from '~/generated-metadata/graphql';
import { removeTypenames } from '~/utils/removeTypenames';

export const useCreateViewFromCurrentView = (viewBarComponentId?: string) => {
  const { performViewApiCreate, performViewApiDestroy } =
    usePerformViewApiPersist();
  const { objectMetadataItem, recordIndexId } = useRecordIndexContextOrThrow();
  const { getCurrentViewSnapshot } =
    useGetCurrentViewSnapshot(viewBarComponentId);

  const anyFieldFilterValueState = useAtomComponentStateCallbackState(
    anyFieldFilterValueComponentState,
    recordIndexId,
  );

  const { performViewFieldApiCreate } = usePerformViewFieldApiPersist();

  const { performViewSortApiCreate } = usePerformViewSortApiPersist();

  const { performViewFilterApiCreate } = usePerformViewFilterApiPersist();

  const { performViewFilterGroupApiCreate } =
    usePerformViewFilterGroupApiPersist();

  const store = useStore();

  const currentRecordFilterGroupsState = useAtomComponentStateCallbackState(
    currentRecordFilterGroupsComponentState,
    recordIndexId,
  );

  const currentRecordSortsState = useAtomComponentStateCallbackState(
    currentRecordSortsComponentState,
    recordIndexId,
  );

  const currentRecordFiltersState = useAtomComponentStateCallbackState(
    currentRecordFiltersComponentState,
    recordIndexId,
  );

  const createViewFromCurrentView = useCallback(
    async ({
      id,
      name,
      icon,
      mainGroupByFieldMetadataId,
      calendarFieldMetadataId,
      calendarEndFieldMetadataId,
      type,
      isPrivate,
      shouldCopyFiltersAndSortsAndAggregate,
    }: Partial<
      Pick<
        GraphQLView,
        | 'id'
        | 'name'
        | 'icon'
        | 'mainGroupByFieldMetadataId'
        | 'calendarFieldMetadataId'
        | 'calendarEndFieldMetadataId'
        | 'type'
        | 'isPrivate'
      >
    > & { shouldCopyFiltersAndSortsAndAggregate: boolean }): Promise<
      string | undefined
    > => {
      const snapshot = getCurrentViewSnapshot();

      if (!isDefined(snapshot)) {
        return undefined;
      }

      const { currentView: sourceView, viewScope } = snapshot;
      const currentRecordFilters = store.get(currentRecordFiltersState);
      const currentRecordFilterGroups = store.get(
        currentRecordFilterGroupsState,
      );
      const currentRecordSorts = store.get(currentRecordSortsState);
      const viewType = type ?? sourceView.type;
      const isBlankScopedView =
        isDefined(viewScope) && !shouldCopyFiltersAndSortsAndAggregate;

      const result = await performViewApiCreate(
        {
          input: {
            id: id ?? v7(),
            name: name ?? sourceView.name,
            icon: icon ?? sourceView.icon,
            key: null,
            kanbanAggregateOperation: shouldCopyFiltersAndSortsAndAggregate
              ? sourceView.kanbanAggregateOperation
              : undefined,
            kanbanAggregateOperationFieldMetadataId:
              shouldCopyFiltersAndSortsAndAggregate
                ? sourceView.kanbanAggregateOperationFieldMetadataId
                : undefined,
            kanbanColumnWidth: shouldCopyFiltersAndSortsAndAggregate
              ? sourceView.kanbanColumnWidth
              : undefined,
            // Follows the group-by it paces rather than being copied on its own
            groupLoadLimit: shouldCopyFiltersAndSortsAndAggregate
              ? sourceView.groupLoadLimit
              : undefined,
            shouldDisplayGroupsAsTabs: shouldCopyFiltersAndSortsAndAggregate
              ? (sourceView.shouldDisplayGroupsAsTabs ?? undefined)
              : undefined,
            mainGroupByFieldMetadataId: shouldCopyFiltersAndSortsAndAggregate
              ? sourceView.mainGroupByFieldMetadataId
              : mainGroupByFieldMetadataId,
            type: viewType,
            objectMetadataId: sourceView.objectMetadataId,
            anyFieldFilterValue: isBlankScopedView
              ? undefined
              : store.get(anyFieldFilterValueState),
            presetFilter: sourceView.presetFilter,
            calendarLayout:
              viewType === ViewType.CALENDAR
                ? ViewCalendarLayout.MONTH
                : undefined,
            calendarFieldMetadataId:
              viewType === ViewType.CALENDAR
                ? calendarFieldMetadataId
                : undefined,
            calendarEndFieldMetadataId:
              viewType === ViewType.CALENDAR
                ? calendarEndFieldMetadataId
                : undefined,
            isPrivate,
          },
        },
        objectMetadataItem.id,
      );

      if (result.status === 'failed') {
        return undefined;
      }

      const newViewId = result.response.data?.createView.id;

      if (!isDefined(newViewId)) {
        throw new Error(doNotTranslate('Failed to create view'));
      }

      const lockedFilter = viewScope?.lockedFilter;

      if (isDefined(lockedFilter)) {
        const lockedFilterResult = await performViewFilterApiCreate([
          {
            input: {
              id: v7(),
              viewId: newViewId,
              fieldMetadataId: lockedFilter.fieldMetadataId,
              operand: lockedFilter.operand,
              value: lockedFilter.value,
            },
          },
        ]);

        if (lockedFilterResult.status === 'failed') {
          await performViewApiDestroy({ id: newViewId });
          return undefined;
        }
      }

      const fieldResult = await performViewFieldApiCreate({
        inputs: sourceView.viewFields
          .filter((viewField) =>
            isRecordFieldSupportedByViewType({
              recordField: viewField,
              viewType,
            }),
          )
          .map((viewField) => ({
            id: v7(),
            fieldMetadataId: viewField.fieldMetadataId,
            position: viewField.position,
            isVisible: viewField.isVisible,
            isCanonical: viewField.isCanonical,
            size: viewField.size,
            aggregateOperation: viewField.aggregateOperation,
            viewFieldGroupId: viewField.viewFieldGroupId,
            relationTargetFieldMetadataId:
              viewField.relationTargetFieldMetadataId,
            relationScope: removeTypenames(viewField.relationScope),
            label: viewField.label,
            viewId: newViewId,
          })),
      });

      if (fieldResult.status === 'failed') {
        return undefined;
      }

      if (!shouldCopyFiltersAndSortsAndAggregate) {
        await performViewSortApiCreate(
          getNewViewDefaultViewSorts(objectMetadataItem).map((viewSort) =>
            mapViewSortToCreateViewSortMutationVariables({
              viewSort,
              viewId: newViewId,
            }),
          ),
        );
      }

      if (shouldCopyFiltersAndSortsAndAggregate) {
        const { recordFilters, recordFilterGroups } = getEditableRecordFilters({
          recordFilters: currentRecordFilters,
          recordFilterGroups: currentRecordFilterGroups,
          reservedFieldMetadataId: viewScope?.reservedFieldMetadataId,
        });
        const viewFilterGroupsToCopy = recordFilterGroups.map(
          (recordFilterGroup) =>
            mapRecordFilterGroupToViewFilterGroup({
              recordFilterGroup,
              view: { id: newViewId },
            }),
        );

        const viewFiltersToCopy = recordFilters.map(
          mapRecordFilterToViewFilter,
        );

        const {
          duplicatedViewFilterGroups: viewFilterGroupsToCreate,
          duplicatedViewFilters: viewFiltersToCreate,
        } = duplicateViewFiltersAndViewFilterGroups({
          viewFilterGroupsToDuplicate: viewFilterGroupsToCopy,
          viewFiltersToDuplicate: viewFiltersToCopy,
        });

        const viewSortsToCreate = currentRecordSorts
          .map((recordSort) => mapRecordSortToViewSort(recordSort))
          .map((viewSort) => ({
            ...viewSort,
            id: v7(),
          }));

        const filterGroupResult = await performViewFilterGroupApiCreate(
          viewFilterGroupsToCreate,
          {
            id: newViewId,
          },
        );

        if (filterGroupResult.status === 'failed') {
          return undefined;
        }

        const createViewFilterInputs = viewFiltersToCreate.map(
          (viewFilter) => ({
            input: {
              id: viewFilter.id,
              fieldMetadataId: viewFilter.fieldMetadataId,
              viewId: newViewId,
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

        const filterResult = await performViewFilterApiCreate(
          createViewFilterInputs,
        );

        if (filterResult.status === 'failed') {
          return undefined;
        }

        const createViewSortInputs = viewSortsToCreate.map((viewSort) =>
          mapViewSortToCreateViewSortMutationVariables({
            viewSort,
            viewId: newViewId,
          }),
        );

        const sortResult = await performViewSortApiCreate(createViewSortInputs);

        if (sortResult.status === 'failed') {
          return undefined;
        }
      }

      return newViewId;
    },
    [
      getCurrentViewSnapshot,
      performViewApiCreate,
      performViewApiDestroy,
      anyFieldFilterValueState,
      objectMetadataItem,
      performViewFieldApiCreate,
      store,
      currentRecordFilterGroupsState,
      currentRecordFiltersState,
      currentRecordSortsState,
      performViewFilterGroupApiCreate,
      performViewFilterApiCreate,
      performViewSortApiCreate,
    ],
  );

  return { createViewFromCurrentView };
};
