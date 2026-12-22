import { contextStoreTargetedRecordsRuleComponentState } from '@/context-store/states/contextStoreTargetedRecordsRuleComponentState';
import { useGetFieldMetadataItemByIdOrThrow } from '@/object-metadata/hooks/useGetFieldMetadataItemById';
import { availableFieldMetadataItemsForFilterFamilySelector } from '@/object-metadata/states/availableFieldMetadataItemsForFilterFamilySelector';
import { availableFieldMetadataItemsForSortFamilySelector } from '@/object-metadata/states/availableFieldMetadataItemsForSortFamilySelector';
import { flattenedFieldMetadataItemsSelector } from '@/object-metadata/states/flattenedFieldMetadataItemsSelector';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { formatFieldMetadataItemAsColumnDefinition } from '@/object-metadata/utils/formatFieldMetadataItemAsColumnDefinition';
import { isHiddenSystemField } from '@/object-metadata/utils/isHiddenSystemField';
import { currentRecordFieldsComponentState } from '@/object-record/record-field/states/currentRecordFieldsComponentState';
import { isRecordFieldSupportedByViewType } from '@/object-record/record-field/utils/isRecordFieldSupportedByViewType';
import { type FieldMetadata } from '@/object-record/record-field/ui/types/FieldMetadata';
import { currentRecordFilterGroupsComponentState } from '@/object-record/record-filter-group/states/currentRecordFilterGroupsComponentState';
import { anyFieldFilterValueComponentState } from '@/object-record/record-filter/states/anyFieldFilterValueComponentState';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { useSetRecordGroups } from '@/object-record/record-group/hooks/useSetRecordGroups';
import { recordIndexGroupFieldMetadataItemComponentState } from '@/object-record/record-index/states/recordIndexGroupFieldMetadataComponentState';
import { currentRecordSortsComponentState } from '@/object-record/record-sort/states/currentRecordSortsComponentState';

import { recordIndexCalendarFieldMetadataIdComponentState } from '@/object-record/record-index/states/recordIndexCalendarFieldMetadataIdComponentState';
import { recordIndexCalendarLayoutComponentState } from '@/object-record/record-index/states/recordIndexCalendarLayoutComponentState';
import { RECORD_BOARD_COLUMN_WIDTH } from '@/object-record/record-board/constants/RecordBoardColumnWidth';
import { clampRecordBoardColumnWidth } from '@/object-record/record-board/utils/clampRecordBoardColumnWidth';
import { recordIndexFieldDefinitionsState } from '@/object-record/record-index/states/recordIndexFieldDefinitionsState';
import { recordIndexGroupAggregateFieldMetadataItemComponentState } from '@/object-record/record-index/states/recordIndexGroupAggregateFieldMetadataItemComponentState';
import { recordIndexGroupAggregateOperationComponentState } from '@/object-record/record-index/states/recordIndexGroupAggregateOperationComponentState';
import { recordIndexGroupLoadLimitComponentState } from '@/object-record/record-index/states/recordIndexGroupLoadLimitComponentState';
import { recordIndexIsCompactComponentState } from '@/object-record/record-index/states/recordIndexIsCompactComponentState';
import { recordIndexListPinnedFieldMetadataIdComponentState } from '@/object-record/record-index/states/recordIndexListPinnedFieldMetadataIdComponentState';
import { recordIndexKanbanColumnWidthComponentState } from '@/object-record/record-index/states/recordIndexKanbanColumnWidthComponentState';
import { recordIndexShouldDisplayGroupsAsTabsComponentState } from '@/object-record/record-index/states/recordIndexShouldDisplayGroupsAsTabsComponentState';
import { recordIndexShouldHideEmptyRecordGroupsComponentState } from '@/object-record/record-index/states/recordIndexShouldHideEmptyRecordGroupsComponentState';
import { recordIndexViewTypeState } from '@/object-record/record-index/states/recordIndexViewTypeState';
import { viewFieldAggregateOperationState } from '@/object-record/record-table/record-table-footer/states/viewFieldAggregateOperationState';
import { type ColumnDefinition } from '@/object-record/record-table/types/ColumnDefinition';
import { convertAggregateOperationToExtendedAggregateOperation } from '@/object-record/utils/convertAggregateOperationToExtendedAggregateOperation';
import { filterAvailableTableColumns } from '@/object-record/utils/filterAvailableTableColumns';
import { getRecordIndexIdFromObjectNamePluralAndViewId } from '@/object-record/utils/getRecordIndexIdFromObjectNamePluralAndViewId';
import { useAvailableComponentInstanceId } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceId';
import { ViewComponentInstanceContext } from '@/views/states/contexts/ViewComponentInstanceContext';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { hasInitializedCurrentRecordFieldsComponentFamilyState } from '@/views/states/hasInitializedCurrentRecordFieldsComponentFamilyState';
import { type View } from '@/views/types/View';
import { mapViewFieldToRecordField } from '@/views/utils/mapViewFieldToRecordField';
import { mapViewFieldsToColumnDefinitions } from '@/views/utils/mapViewFieldsToColumnDefinitions';
import { mapViewFilterGroupsToRecordFilterGroups } from '@/views/utils/mapViewFilterGroupsToRecordFilterGroups';
import { mapViewFiltersToFilters } from '@/views/utils/mapViewFiltersToFilters';
import { atom, useStore } from 'jotai';
import { useCallback } from 'react';
import { DEFAULT_VIEW_GROUP_LOAD_LIMIT } from 'twenty-shared/constants';
import { fastDeepEqual, isDefined } from 'twenty-shared/utils';
import { ViewCalendarLayout } from '~/generated-metadata/graphql';

export const useLoadRecordIndexStates = () => {
  const store = useStore();

  const contextStoreTargetedRecordsRuleAtom =
    useAtomComponentStateCallbackState(
      contextStoreTargetedRecordsRuleComponentState,
    );

  const recordIndexGroupFieldMetadataItemAtom =
    useAtomComponentStateCallbackState(
      recordIndexGroupFieldMetadataItemComponentState,
    );

  const recordIndexGroupAggregateOperationAtom =
    useAtomComponentStateCallbackState(
      recordIndexGroupAggregateOperationComponentState,
    );

  const recordIndexGroupAggregateFieldMetadataItemAtom =
    useAtomComponentStateCallbackState(
      recordIndexGroupAggregateFieldMetadataItemComponentState,
    );

  const recordIndexShouldHideEmptyRecordGroupsAtom =
    useAtomComponentStateCallbackState(
      recordIndexShouldHideEmptyRecordGroupsComponentState,
    );

  const recordIndexShouldDisplayGroupsAsTabsAtom =
    useAtomComponentStateCallbackState(
      recordIndexShouldDisplayGroupsAsTabsComponentState,
    );

  const recordIndexKanbanColumnWidthAtom = useAtomComponentStateCallbackState(
    recordIndexKanbanColumnWidthComponentState,
  );

  const recordIndexGroupLoadLimitAtom = useAtomComponentStateCallbackState(
    recordIndexGroupLoadLimitComponentState,
  );

  const ambientViewInstanceId = useAvailableComponentInstanceId(
    ViewComponentInstanceContext,
  );

  const { getFieldMetadataItemByIdOrThrow } =
    useGetFieldMetadataItemByIdOrThrow();

  const { setRecordGroupsFromViewGroups } = useSetRecordGroups();

  const syncRecordIndexViewFields = useCallback(
    (
      view: Pick<View, 'id' | 'type' | 'viewFields'>,
      objectMetadataItem: EnrichedObjectMetadataItem,
      options?: { skipGlobalIndexStates?: boolean; recordIndexId?: string },
    ) => {
      const activeFieldMetadataItems = objectMetadataItem.fields.filter(
        (field) => field.isActive && !isHiddenSystemField(field),
      );

      const filterableFieldMetadataItems = store.get(
        availableFieldMetadataItemsForFilterFamilySelector.selectorFamily({
          objectMetadataItemId: objectMetadataItem.id,
        }),
      );

      const sortableFieldMetadataItems = store.get(
        availableFieldMetadataItemsForSortFamilySelector.selectorFamily({
          objectMetadataItemId: objectMetadataItem.id,
        }),
      );

      const columnDefinitions: ColumnDefinition<FieldMetadata>[] =
        activeFieldMetadataItems
          .map((field, index) =>
            formatFieldMetadataItemAsColumnDefinition({
              position: index,
              field,
              objectMetadataItem,
            }),
          )
          .filter(filterAvailableTableColumns)
          .map((column) => {
            const existsInFilterDefinitions = filterableFieldMetadataItems.some(
              (fieldMetadataItem) =>
                fieldMetadataItem.id === column.fieldMetadataId,
            );

            const existsInSortDefinitions = sortableFieldMetadataItems.some(
              (fieldMetadataItem) =>
                fieldMetadataItem.id === column.fieldMetadataId,
            );

            return {
              ...column,
              isFilterable: existsInFilterDefinitions,
              isSortable: existsInSortDefinitions,
            };
          });

      const newFieldDefinitions = mapViewFieldsToColumnDefinitions({
        viewFields: view.viewFields,
        columnDefinitions,
      });

      const recordFields = view.viewFields
        .map(mapViewFieldToRecordField)
        .filter((recordField) =>
          isRecordFieldSupportedByViewType({
            recordField,
            viewType: view.type,
          }),
        );

      const recordIndexId =
        options?.recordIndexId ??
        ambientViewInstanceId ??
        getRecordIndexIdFromObjectNamePluralAndViewId(
          objectMetadataItem.namePlural,
          view.id,
        );

      const recordIndexFieldDefinitionsAtom =
        recordIndexFieldDefinitionsState.atomFamily({
          instanceId: recordIndexId,
        });

      const currentRecordFieldsAtom =
        currentRecordFieldsComponentState.atomFamily({
          instanceId: recordIndexId,
        });

      const hasInitializedFieldsAtom =
        hasInitializedCurrentRecordFieldsComponentFamilyState.atomFamily({
          instanceId: recordIndexId,
          familyKey: { viewId: view.id },
        });

      store.set(
        atom(null, (get, batchSet) => {
          const existingFieldDefs = get(recordIndexFieldDefinitionsAtom);

          if (!fastDeepEqual(existingFieldDefs, newFieldDefinitions)) {
            batchSet(recordIndexFieldDefinitionsAtom, newFieldDefinitions);
          }

          for (const viewField of view.viewFields) {
            const viewFieldMetadataType = objectMetadataItem.fields?.find(
              (field) => field.id === viewField.fieldMetadataId,
            )?.type;

            const existingAggregateOp = get(
              viewFieldAggregateOperationState.atomFamily({
                viewFieldId: viewField.id,
              }),
            );

            const convertedViewFieldAggregateOp = isDefined(
              viewField.aggregateOperation,
            )
              ? convertAggregateOperationToExtendedAggregateOperation(
                  viewField.aggregateOperation,
                  viewFieldMetadataType,
                )
              : viewField.aggregateOperation;

            if (existingAggregateOp !== convertedViewFieldAggregateOp) {
              batchSet(
                viewFieldAggregateOperationState.atomFamily({
                  viewFieldId: viewField.id,
                }),
                convertedViewFieldAggregateOp,
              );
            }
          }

          const existingRecordFields = get(currentRecordFieldsAtom);

          if (!fastDeepEqual(existingRecordFields, recordFields)) {
            batchSet(currentRecordFieldsAtom, recordFields);
          }

          batchSet(hasInitializedFieldsAtom, true);
        }),
      );
    },
    [ambientViewInstanceId, store],
  );

  const loadRecordIndexDisplayStates = useCallback(
    (
      view: View,
      objectMetadataItem: EnrichedObjectMetadataItem,
      options?: {
        recordIndexId?: string;
        shouldClearMissingAggregate?: boolean;
      },
    ) => {
      let recordIndexGroupFieldMetadataItemValue = undefined;
      if (isDefined(view.mainGroupByFieldMetadataId)) {
        const { fieldMetadataItem } = getFieldMetadataItemByIdOrThrow(
          view.mainGroupByFieldMetadataId,
        );
        recordIndexGroupFieldMetadataItemValue = fieldMetadataItem;
      }

      const recordIndexGroupAggregateFieldMetadataItemValue =
        objectMetadataItem.fields?.find(
          (field) => field.id === view.kanbanAggregateOperationFieldMetadataId,
        );

      let convertedAggregateOperation = undefined;
      if (isDefined(view.kanbanAggregateOperation)) {
        convertedAggregateOperation =
          convertAggregateOperationToExtendedAggregateOperation(
            view.kanbanAggregateOperation,
            recordIndexGroupAggregateFieldMetadataItemValue?.type,
          );
      }

      const recordIndexId =
        options?.recordIndexId ??
        ambientViewInstanceId ??
        getRecordIndexIdFromObjectNamePluralAndViewId(
          objectMetadataItem.namePlural,
          view.id,
        );

      const recordIndexViewTypeAtom = recordIndexViewTypeState.atomFamily({
        instanceId: recordIndexId,
      });

      syncRecordIndexViewFields(view, objectMetadataItem, {
        recordIndexId,
      });

      store.set(
        atom(null, (_get, batchSet) => {
          batchSet(recordIndexViewTypeAtom, view.type);

          const recordCalendarInstanceId = recordIndexId;

          if (isDefined(recordCalendarInstanceId)) {
            batchSet(
              recordIndexCalendarFieldMetadataIdComponentState.atomFamily({
                instanceId: recordCalendarInstanceId,
              }),
              view.calendarFieldMetadataId ?? null,
            );
            batchSet(
              recordIndexCalendarLayoutComponentState.atomFamily({
                instanceId: recordCalendarInstanceId,
              }),
              view.calendarLayout ?? ViewCalendarLayout.MONTH,
            );
          }

          batchSet(
            recordIndexListPinnedFieldMetadataIdComponentState.atomFamily({
              instanceId: recordIndexId,
            }),
            view.listPinnedFieldMetadataId ?? null,
          );

          batchSet(
            recordIndexIsCompactComponentState.atomFamily({
              instanceId: recordIndexId,
            }),
            view.isCompact,
          );

          batchSet(
            recordIndexShouldHideEmptyRecordGroupsAtom,
            view.shouldHideEmptyGroups,
          );

          batchSet(
            recordIndexShouldDisplayGroupsAsTabsAtom,
            view.shouldDisplayGroupsAsTabs ?? false,
          );

          batchSet(
            recordIndexKanbanColumnWidthAtom,
            clampRecordBoardColumnWidth(
              view.kanbanColumnWidth ?? RECORD_BOARD_COLUMN_WIDTH,
            ),
          );

          // Mocks and views cached before this column existed have no groupLoadLimit
          batchSet(
            recordIndexGroupLoadLimitAtom,
            view.groupLoadLimit ?? DEFAULT_VIEW_GROUP_LOAD_LIMIT,
          );

          if (isDefined(recordIndexGroupFieldMetadataItemValue)) {
            batchSet(
              recordIndexGroupFieldMetadataItemAtom,
              recordIndexGroupFieldMetadataItemValue,
            );
          }

          if (
            isDefined(convertedAggregateOperation) ||
            options?.shouldClearMissingAggregate === true
          ) {
            batchSet(
              recordIndexGroupAggregateOperationAtom,
              convertedAggregateOperation ?? null,
            );
          }

          if (
            isDefined(recordIndexGroupAggregateFieldMetadataItemValue) ||
            options?.shouldClearMissingAggregate === true
          ) {
            batchSet(
              recordIndexGroupAggregateFieldMetadataItemAtom,
              recordIndexGroupAggregateFieldMetadataItemValue ?? null,
            );
          }
        }),
      );

      setRecordGroupsFromViewGroups({
        mainGroupByFieldMetadataId: view.mainGroupByFieldMetadataId ?? '',
        viewGroups: view.viewGroups,
        objectMetadataItem,
        recordIndexId,
      });
    },
    [
      store,
      ambientViewInstanceId,
      recordIndexGroupFieldMetadataItemAtom,
      recordIndexGroupAggregateOperationAtom,
      recordIndexGroupAggregateFieldMetadataItemAtom,
      recordIndexShouldHideEmptyRecordGroupsAtom,
      recordIndexShouldDisplayGroupsAsTabsAtom,
      recordIndexKanbanColumnWidthAtom,
      recordIndexGroupLoadLimitAtom,
      getFieldMetadataItemByIdOrThrow,
      setRecordGroupsFromViewGroups,
      syncRecordIndexViewFields,
    ],
  );

  const loadRecordIndexStates = useCallback(
    (
      view: View,
      objectMetadataItem: EnrichedObjectMetadataItem,
      options?: {
        skipGlobalIndexStates?: boolean;
        recordIndexId?: string;
        shouldClearMissingAggregate?: boolean;
      },
    ) => {
      const flattenedFieldMetadataItems = store.get(
        flattenedFieldMetadataItemsSelector.atom,
      );
      const recordFilters = mapViewFiltersToFilters(
        view.viewFilters,
        flattenedFieldMetadataItems,
      );

      const recordFilterGroups = mapViewFilterGroupsToRecordFilterGroups(
        view.viewFilterGroups ?? [],
      );

      const contextStoreFilters = mapViewFiltersToFilters(
        view.viewFilters,
        flattenedFieldMetadataItems,
      );

      const recordIndexId =
        options?.recordIndexId ??
        ambientViewInstanceId ??
        getRecordIndexIdFromObjectNamePluralAndViewId(
          objectMetadataItem.namePlural,
          view.id,
        );

      store.set(
        atom(null, (get, batchSet) => {
          batchSet(
            currentRecordFiltersComponentState.atomFamily({
              instanceId: recordIndexId,
            }),
            recordFilters,
          );
          batchSet(
            currentRecordFilterGroupsComponentState.atomFamily({
              instanceId: recordIndexId,
            }),
            recordFilterGroups,
          );
          batchSet(
            anyFieldFilterValueComponentState.atomFamily({
              instanceId: recordIndexId,
            }),
            view.anyFieldFilterValue ?? '',
          );
          batchSet(
            currentRecordSortsComponentState.atomFamily({
              instanceId: recordIndexId,
            }),
            view.viewSorts,
          );

          const prevRule = get(contextStoreTargetedRecordsRuleAtom);
          batchSet(contextStoreTargetedRecordsRuleAtom, {
            ...prevRule,
            filters: contextStoreFilters,
          });
        }),
      );

      loadRecordIndexDisplayStates(view, objectMetadataItem, {
        recordIndexId,
        shouldClearMissingAggregate: options?.shouldClearMissingAggregate,
      });
    },
    [
      store,
      ambientViewInstanceId,
      contextStoreTargetedRecordsRuleAtom,
      loadRecordIndexDisplayStates,
    ],
  );

  return {
    loadRecordIndexStates,
    loadRecordIndexDisplayStates,
    syncRecordIndexViewFields,
  };
};
