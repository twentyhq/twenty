import { useStore } from 'jotai';
import {
  isDefined,
  isRecordFilterOperandExpectingValue,
} from 'twenty-shared/utils';

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { useCreateEmptyRecordFilterFromFieldMetadataItem } from '@/object-record/record-filter/hooks/useCreateEmptyRecordFilterFromFieldMetadataItem';
import { useUpsertRecordFilter } from '@/object-record/record-filter/hooks/useUpsertRecordFilter';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { findNonAdvancedRecordFilterForColumn } from '@/object-record/record-table/record-table-header/utils/findNonAdvancedRecordFilterForColumn';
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
  }: FilteredFieldMetadataItems) => {
    const existingRecordFilter = findNonAdvancedRecordFilterForColumn({
      recordFilters: store.get(currentRecordFiltersCallbackState),
      fieldMetadataItemId: fieldMetadataItem.id,
      relationTargetFieldMetadataId: relationTargetFieldMetadataItem?.id,
    });

    const recordFilter =
      existingRecordFilter ??
      createEmptyRecordFilter({
        fieldMetadataItem,
        relationTargetFieldMetadataItem,
      });

    if (!isDefined(existingRecordFilter)) {
      upsertRecordFilter(recordFilter);
    }

    setEditableFilterChipDropdownStates(recordFilter);

    const valueDropdownId = getEditableChipDropdownId({
      recordFilterId: recordFilter.id,
    });

    document
      .querySelector(`[data-click-outside-id="${valueDropdownId}"]`)
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });

    if (isRecordFilterValueTypedInline(recordFilter)) {
      document
        .getElementById(
          getEditableChipValueInputId({ recordFilterId: recordFilter.id }),
        )
        ?.focus();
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
