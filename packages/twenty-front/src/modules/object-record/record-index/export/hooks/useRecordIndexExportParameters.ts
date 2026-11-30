import { contextStoreTargetedRecordsRuleComponentState } from '@/context-store/states/contextStoreTargetedRecordsRuleComponentState';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { useObjectOptionsForBoard } from '@/object-record/object-options-dropdown/hooks/useObjectOptionsForBoard';
import { isLookupColumnsEnabledSelector } from '@/object-record/record-column-lookup/states/isLookupColumnsEnabledSelector';
import { visibleRecordFieldsComponentSelector } from '@/object-record/record-field/states/visibleRecordFieldsComponentSelector';
import { currentRecordFilterGroupsComponentState } from '@/object-record/record-filter-group/states/currentRecordFilterGroupsComponentState';
import { anyFieldFilterValueComponentState } from '@/object-record/record-filter/states/anyFieldFilterValueComponentState';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { useRecordGroupFilter } from '@/object-record/record-group/hooks/useRecordGroupFilter';
import { computeRecordExportSelectionFilter } from '@/object-record/record-index/export/utils/computeRecordExportSelectionFilter';
import { getRecordIndexExportViewFields } from '@/object-record/record-index/export/utils/getRecordIndexExportViewFields';
import { recordIndexGroupFieldMetadataItemComponentState } from '@/object-record/record-index/states/recordIndexGroupFieldMetadataComponentState';
import { currentRecordSortsComponentState } from '@/object-record/record-sort/states/currentRecordSortsComponentState';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { ViewType } from '@/views/types/ViewType';
import { mapRecordFilterGroupLogicalOperatorToViewFilterGroupLogicalOperator } from '@/views/utils/mapRecordFilterGroupLogicalOperatorToViewFilterGroupLogicalOperator';
import { mapRecordFilterToViewFilter } from '@/views/utils/mapRecordFilterToViewFilter';
import { mapRecordSortToViewSort } from '@/views/utils/mapRecordSortToViewSort';
import { combineFilters, isDefined } from 'twenty-shared/utils';
import {
  type CreateRecordExportInput,
  type ViewDraftInput,
} from '~/generated-metadata/graphql';

export const useRecordIndexExportParameters = ({
  objectMetadataItem,
  recordIndexId,
  viewType = ViewType.TABLE,
}: {
  objectMetadataItem: EnrichedObjectMetadataItem;
  recordIndexId: string;
  viewType?: ViewType;
}): CreateRecordExportInput & { view: ViewDraftInput } => {
  const { hiddenBoardFields } = useObjectOptionsForBoard({
    objectNameSingular: objectMetadataItem.nameSingular,
    recordBoardId: recordIndexId,
    viewBarId: recordIndexId,
  });

  const recordIndexGroupFieldMetadataItem = useAtomComponentStateValue(
    recordIndexGroupFieldMetadataItemComponentState,
    recordIndexId,
  );

  const hiddenKanbanFieldColumn = hiddenBoardFields.find(
    (column) =>
      column.metadata.fieldName === recordIndexGroupFieldMetadataItem?.name,
  );

  const contextStoreTargetedRecordsRule = useAtomComponentStateValue(
    contextStoreTargetedRecordsRuleComponentState,
  );

  const currentRecordFilters = useAtomComponentStateValue(
    currentRecordFiltersComponentState,
    recordIndexId,
  );

  const currentRecordFilterGroups = useAtomComponentStateValue(
    currentRecordFilterGroupsComponentState,
    recordIndexId,
  );

  const currentRecordSorts = useAtomComponentStateValue(
    currentRecordSortsComponentState,
    recordIndexId,
  );

  const anyFieldFilterValue = useAtomComponentStateValue(
    anyFieldFilterValueComponentState,
    recordIndexId,
  );

  const visibleRecordFields = useAtomComponentSelectorValue(
    visibleRecordFieldsComponentSelector,
    recordIndexId,
  );

  const { recordGroupFilter } = useRecordGroupFilter(objectMetadataItem.fields);
  const { currentView } = useGetCurrentViewOnly();
  const { objectMetadataItems } = useObjectMetadataItems();
  const isLookupColumnsEnabled = useAtomStateValue(
    isLookupColumnsEnabledSelector,
  );
  const { userTimezone } = useUserTimezone();

  return {
    objectMetadataId: objectMetadataItem.id,
    view: {
      viewFields: [
        ...getRecordIndexExportViewFields({
          recordFields: visibleRecordFields,
          objectMetadataItem,
          objectMetadataItems,
          isLookupColumnsEnabled,
        }),
        ...(isDefined(hiddenKanbanFieldColumn) && viewType === ViewType.KANBAN
          ? [{ fieldMetadataId: hiddenKanbanFieldColumn.fieldMetadataId }]
          : []),
      ],
      viewFilters: currentRecordFilters.map((recordFilter) => {
        const viewFilter = mapRecordFilterToViewFilter(recordFilter);

        return {
          id: viewFilter.id,
          fieldMetadataId: viewFilter.fieldMetadataId,
          operand: viewFilter.operand,
          value: viewFilter.value,
          viewFilterGroupId: viewFilter.viewFilterGroupId,
          subFieldName: viewFilter.subFieldName,
          relationTargetFieldMetadataId:
            viewFilter.relationTargetFieldMetadataId,
        };
      }),
      viewFilterGroups: currentRecordFilterGroups.map((recordFilterGroup) => ({
        id: recordFilterGroup.id,
        parentViewFilterGroupId: recordFilterGroup.parentRecordFilterGroupId,
        logicalOperator:
          mapRecordFilterGroupLogicalOperatorToViewFilterGroupLogicalOperator({
            recordFilterGroupLogicalOperator: recordFilterGroup.logicalOperator,
          }),
      })),
      viewSorts: currentRecordSorts.map((recordSort) => {
        const viewSort = mapRecordSortToViewSort(recordSort);

        return {
          fieldMetadataId: viewSort.fieldMetadataId,
          direction: viewSort.direction,
          subFieldName: viewSort.subFieldName,
          relationTargetFieldMetadataId: viewSort.relationTargetFieldMetadataId,
        };
      }),
      anyFieldFilterValue,
      presetFilter: currentView?.presetFilter,
    },
    // The selection and the open record group narrow the rows of the view
    filter: combineFilters([
      recordGroupFilter,
      computeRecordExportSelectionFilter(contextStoreTargetedRecordsRule),
    ]),
    timeZone: userTimezone,
  };
};
