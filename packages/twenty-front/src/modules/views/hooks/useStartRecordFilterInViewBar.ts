import { useStore } from 'jotai';
import {
  isDefined,
  isRecordFilterOperandExpectingValue,
} from 'twenty-shared/utils';

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { useCheckIsSoftDeleteFilter } from '@/object-record/record-filter/hooks/useCheckIsSoftDeleteFilter';
import { useCreateEmptyRecordFilterFromFieldMetadataItem } from '@/object-record/record-filter/hooks/useCreateEmptyRecordFilterFromFieldMetadataItem';
import { useRemoveRecordFilter } from '@/object-record/record-filter/hooks/useRemoveRecordFilter';
import { useUpsertRecordFilter } from '@/object-record/record-filter/hooks/useUpsertRecordFilter';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { findNonAdvancedRecordFilterForColumn } from '@/object-record/record-filter/utils/findNonAdvancedRecordFilterForColumn';
import { useOpenDropdown } from '@/ui/layout/dropdown/hooks/useOpenDropdown';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { editableFilterChipOpenedSegmentComponentState } from '@/views/editable-chip/states/editableFilterChipOpenedSegmentComponentState';
import { getEditableChipDropdownId } from '@/views/editable-chip/utils/getEditableChipDropdownId';
import { getEditableChipPickerDropdownId } from '@/views/editable-chip/utils/getEditableChipPickerDropdownId';
import { getEditableChipValueInputId } from '@/views/editable-chip/utils/getEditableChipValueInputId';
import { isRecordFilterValueTypedInline } from '@/views/editable-chip/utils/isRecordFilterValueTypedInline';
import { useSetEditableFilterChipDropdownStates } from '@/views/hooks/useSetEditableFilterChipDropdownStates';

type FilteredFieldMetadataItems = {
  fieldMetadataItem: FieldMetadataItem;
  relationTargetFieldMetadataItem?: FieldMetadataItem;
};

export const useStartRecordFilterInViewBar = () => {
  const store = useStore();
  const currentRecordFiltersCallbackState = useAtomComponentStateCallbackState(
    currentRecordFiltersComponentState,
  );

  const { openDropdown } = useOpenDropdown();
  const { upsertRecordFilter } = useUpsertRecordFilter();
  const { removeRecordFilter } = useRemoveRecordFilter();
  const { isSeeDeletedRecordsFilter } = useCheckIsSoftDeleteFilter();
  const {
    createEmptyRecordFilterFromFieldMetadataItem,
    createEmptyRelationTargetRecordFilter,
  } = useCreateEmptyRecordFilterFromFieldMetadataItem();
  const { setEditableFilterChipDropdownStates } =
    useSetEditableFilterChipDropdownStates();

  const createEmptyRecordFilter = ({
    fieldMetadataItem,
    relationTargetFieldMetadataItem,
  }: FilteredFieldMetadataItems) => {
    if (!isDefined(relationTargetFieldMetadataItem)) {
      return createEmptyRecordFilterFromFieldMetadataItem(fieldMetadataItem)
        .newRecordFilter;
    }

    return createEmptyRelationTargetRecordFilter({
      sourceFieldMetadataItem: fieldMetadataItem,
      relationTargetFieldMetadataItem,
    }).newRecordFilter;
  };

  const startRecordFilterInViewBar = ({
    fieldMetadataItem,
    relationTargetFieldMetadataItem,
    recordFilterIdToReplace,
  }: FilteredFieldMetadataItems & { recordFilterIdToReplace?: string }) => {
    const existingRecordFilter = findNonAdvancedRecordFilterForColumn({
      recordFilters: store
        .get(currentRecordFiltersCallbackState)
        .filter((recordFilter) => !isSeeDeletedRecordsFilter(recordFilter)),
      fieldMetadataItemId: fieldMetadataItem.id,
      relationTargetFieldMetadataId: relationTargetFieldMetadataItem?.id,
    });

    const newRecordFilter = createEmptyRecordFilter({
      fieldMetadataItem,
      relationTargetFieldMetadataItem,
    });

    const recordFilter = existingRecordFilter ?? {
      ...newRecordFilter,
      id: recordFilterIdToReplace ?? newRecordFilter.id,
    };

    if (!isDefined(existingRecordFilter)) {
      upsertRecordFilter(recordFilter);
    } else if (isDefined(recordFilterIdToReplace)) {
      removeRecordFilter({ recordFilterId: recordFilterIdToReplace });
    }

    setEditableFilterChipDropdownStates(recordFilter);

    const valueDropdownId = getEditableChipDropdownId({
      recordFilterId: recordFilter.id,
    });

    document
      .querySelector(`[data-click-outside-id="${valueDropdownId}"]`)
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });

    if (isRecordFilterValueTypedInline(recordFilter)) {
      if (isDefined(existingRecordFilter)) {
        document
          .getElementById(
            getEditableChipValueInputId({ recordFilterId: recordFilter.id }),
          )
          ?.focus();
      }
      return;
    }

    if (!isRecordFilterOperandExpectingValue(recordFilter.operand)) {
      store.set(
        editableFilterChipOpenedSegmentComponentState.atomFamily({
          instanceId: valueDropdownId,
        }),
        'operand',
      );
      openDropdown({
        dropdownComponentInstanceIdFromProps: getEditableChipPickerDropdownId({
          recordFilterId: recordFilter.id,
        }),
      });
      return;
    }

    openDropdown({ dropdownComponentInstanceIdFromProps: valueDropdownId });
  };

  return { startRecordFilterInViewBar };
};
