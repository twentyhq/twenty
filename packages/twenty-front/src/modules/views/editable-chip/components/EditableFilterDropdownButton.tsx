import { useRecordFilterChipMenus } from '@/object-record/record-filter/hooks/useRecordFilterChipMenus';
import { getEmptyRecordFilterChipInput } from '@/object-record/record-filter/utils/getEmptyRecordFilterChipInput';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { findNonAdvancedRecordFilterForColumn } from '@/object-record/record-table/record-table-header/utils/findNonAdvancedRecordFilterForColumn';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useStartRecordFilterInViewBar } from '@/views/hooks/useStartRecordFilterInViewBar';
import { type MouseEvent, useCallback, useState } from 'react';
import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { type RecordFilterOperand } from 'twenty-shared/types';
import {
  isDefined,
  isRecordFilterOperandExpectingValue,
} from 'twenty-shared/utils';
import { type DropdownDismissEvent } from 'twenty-ui/components/navigation';

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { objectFilterDropdownSearchInputComponentState } from '@/object-record/object-filter-dropdown/states/objectFilterDropdownSearchInputComponentState';
import { isFilterOnActorWorkspaceMemberSubField } from '@/object-record/object-filter-dropdown/utils/isFilterOnActorWorkspaceMemberSubField';
import { useCreateEmptyRecordFilterFromFieldMetadataItem } from '@/object-record/record-filter/hooks/useCreateEmptyRecordFilterFromFieldMetadataItem';
import { useRemoveRecordFilter } from '@/object-record/record-filter/hooks/useRemoveRecordFilter';
import { useUpsertRecordFilter } from '@/object-record/record-filter/hooks/useUpsertRecordFilter';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { type RecordFilterChipSegment } from '@/object-record/record-filter/types/RecordFilterChipSegment';
import { isRecordFilterConsideredEmpty } from '@/object-record/record-filter/utils/isRecordFilterConsideredEmpty';
import { Dropdown } from '@/ui/layout/dropdown/components/Dropdown';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentState';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { EditableFilterChip } from '@/views/editable-chip/components/EditableFilterChip';
import { EditableFilterChipDropdownContent } from '@/views/editable-chip/components/EditableFilterChipDropdownContent';
import { EditableFilterChipFieldMenu } from '@/views/editable-chip/components/EditableFilterChipFieldMenu';
import { EditableFilterChipOperandMenu } from '@/views/editable-chip/components/EditableFilterChipOperandMenu';
import { EditableFilterChipValueInput } from '@/views/editable-chip/components/EditableFilterChipValueInput';
import { EditableRelationFilterChip } from '@/views/editable-chip/components/EditableRelationFilterChip';
import { editableFilterChipOpenedSegmentComponentState } from '@/views/editable-chip/states/editableFilterChipOpenedSegmentComponentState';
import { getEditableChipDropdownId } from '@/views/editable-chip/utils/getEditableChipDropdownId';
import { getEditableChipPickerDropdownId } from '@/views/editable-chip/utils/getEditableChipPickerDropdownId';
import { getEditableChipValueInputId } from '@/views/editable-chip/utils/getEditableChipValueInputId';
import { isRecordFilterValueTypedInline } from '@/views/editable-chip/utils/isRecordFilterValueTypedInline';
import { useSetEditableFilterChipDropdownStates } from '@/views/hooks/useSetEditableFilterChipDropdownStates';

type EditableFilterDropdownButtonProps = {
  recordFilter: RecordFilter;
};

export const EditableFilterDropdownButton = ({
  recordFilter,
}: EditableFilterDropdownButtonProps) => {
  const { t } = useLingui();
  const store = useStore();
  const valueDropdownId = getEditableChipDropdownId({
    recordFilterId: recordFilter.id,
  });
  const pickerDropdownId = getEditableChipPickerDropdownId({
    recordFilterId: recordFilter.id,
  });

  const {
    menuAnchorElement,
    setChipElement,
    setSegmentElement,
    openMenuDropdownId,
    getIsMenuOpen,
    getIsAnyMenuOpen,
    openMenu,
    closeMenus,
    isChipPress,
  } = useRecordFilterChipMenus([valueDropdownId, pickerDropdownId]);

  const [isNewlyAdded] = useState(
    () =>
      getIsMenuOpen(valueDropdownId) ||
      isRecordFilterConsideredEmpty(recordFilter),
  );

  const handleChipRef = useCallback(
    (node: HTMLDivElement | null) => {
      setChipElement(node);

      if (isNewlyAdded) {
        node?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    },
    [isNewlyAdded, setChipElement],
  );

  const [editableFilterChipOpenedSegment, setEditableFilterChipOpenedSegment] =
    useAtomComponentState(
      editableFilterChipOpenedSegmentComponentState,
      valueDropdownId,
    );
  const currentRecordFiltersCallbackState = useAtomComponentStateCallbackState(
    currentRecordFiltersComponentState,
  );

  const { removeRecordFilter } = useRemoveRecordFilter();
  const { upsertRecordFilter } = useUpsertRecordFilter();
  const { createEmptyRecordFilterFromFieldMetadataItem } =
    useCreateEmptyRecordFilterFromFieldMetadataItem();
  const { setEditableFilterChipDropdownStates } =
    useSetEditableFilterChipDropdownStates();
  const { startRecordFilterInViewBar } = useStartRecordFilterInViewBar();
  const setObjectFilterDropdownSearchInput = useSetAtomComponentState(
    objectFilterDropdownSearchInputComponentState,
  );

  const isValueTypedInline = isRecordFilterValueTypedInline(recordFilter);
  const valueInputId = getEditableChipValueInputId({
    recordFilterId: recordFilter.id,
  });

  const openPickerMenu = (
    segment: Exclude<RecordFilterChipSegment, 'value'>,
  ) => {
    setEditableFilterChipOpenedSegment(segment);
    openMenu(pickerDropdownId);
  };

  const getOpenedSegment = () => {
    if (openMenuDropdownId === valueDropdownId) {
      return 'value';
    }

    return openMenuDropdownId === pickerDropdownId
      ? editableFilterChipOpenedSegment
      : undefined;
  };

  const handleSegmentClick = (
    segment: RecordFilterChipSegment,
    event: MouseEvent<HTMLButtonElement>,
  ) => {
    if (getOpenedSegment() === segment) {
      closeMenus();
      return;
    }

    setEditableFilterChipDropdownStates(recordFilter);
    setObjectFilterDropdownSearchInput('');
    setSegmentElement(event.currentTarget);

    if (segment === 'value') {
      openMenu(valueDropdownId);
    } else {
      openPickerMenu(segment);
    }
  };

  const handleRemove = () => {
    closeMenus();
    removeRecordFilter({ recordFilterId: recordFilter.id });
  };

  const getCurrentRecordFilter = () =>
    store
      .get(currentRecordFiltersCallbackState)
      .find(({ id }) => id === recordFilter.id);

  const removeRecordFilterIfLeftEmpty = () => {
    const currentRecordFilter = getCurrentRecordFilter();

    if (
      isDefined(currentRecordFilter) &&
      !getIsAnyMenuOpen() &&
      isRecordFilterConsideredEmpty(currentRecordFilter)
    ) {
      removeRecordFilter({ recordFilterId: currentRecordFilter.id });
    }
  };

  const handleMenuClose = () => {
    const currentRecordFilter = getCurrentRecordFilter();

    if (
      isDefined(currentRecordFilter) &&
      !isRecordFilterValueTypedInline(currentRecordFilter)
    ) {
      removeRecordFilterIfLeftEmpty();
    }
  };

  const handlePickerOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      handleMenuClose();
    }
  };

  const handlePickerInteractOutside = (event: DropdownDismissEvent) => {
    if (isChipPress(event)) {
      event.preventDefault();
      return;
    }

    closeMenus();
    removeRecordFilterIfLeftEmpty();
  };

  const getFinalFocusElement = () =>
    getEmptyRecordFilterChipInput(valueInputId) ?? true;

  const handleOperandSelect = (operand: RecordFilterOperand) => {
    const recordFilterWithOperand = { ...recordFilter, operand };
    const hasOperandStartedExpectingValue =
      isRecordFilterOperandExpectingValue(operand) &&
      !isRecordFilterOperandExpectingValue(recordFilter.operand);

    if (
      !isRecordFilterValueTypedInline(recordFilterWithOperand) &&
      (hasOperandStartedExpectingValue ||
        isRecordFilterConsideredEmpty(recordFilterWithOperand))
    ) {
      openMenu(valueDropdownId);
    } else {
      closeMenus();
    }
  };

  const handleFieldSelect = (fieldMetadataItem: FieldMetadataItem) => {
    setObjectFilterDropdownSearchInput('');

    if (
      fieldMetadataItem.id === recordFilter.fieldMetadataId &&
      !isDefined(recordFilter.relationTargetFieldMetadataId)
    ) {
      closeMenus();
      return;
    }

    const existingRecordFilterOnField = findNonAdvancedRecordFilterForColumn({
      recordFilters: store.get(currentRecordFiltersCallbackState),
      fieldMetadataItemId: fieldMetadataItem.id,
      relationTargetFieldMetadataId: undefined,
    });

    if (isDefined(existingRecordFilterOnField)) {
      closeMenus();
      removeRecordFilter({ recordFilterId: recordFilter.id });
      startRecordFilterInViewBar({ fieldMetadataItem });
      return;
    }

    const { newRecordFilter } =
      createEmptyRecordFilterFromFieldMetadataItem(fieldMetadataItem);
    const recordFilterOnNewField = { ...newRecordFilter, id: recordFilter.id };

    upsertRecordFilter(recordFilterOnNewField);
    setEditableFilterChipDropdownStates(recordFilterOnNewField);

    if (isRecordFilterValueTypedInline(recordFilterOnNewField)) {
      closeMenus();
    } else {
      openMenu(valueDropdownId);
    }
  };

  const ChipComponent =
    recordFilter.type === 'RELATION' ||
    isFilterOnActorWorkspaceMemberSubField(recordFilter.subFieldName)
      ? EditableRelationFilterChip
      : EditableFilterChip;

  return (
    <>
      <ChipComponent
        ref={handleChipRef}
        recordFilter={recordFilter}
        clickOutsideId={valueDropdownId}
        onRemove={handleRemove}
        onSegmentClick={handleSegmentClick}
        openedSegment={getOpenedSegment()}
        valueInput={
          isValueTypedInline ? (
            <EditableFilterChipValueInput
              key={recordFilter.fieldMetadataId}
              recordFilter={recordFilter}
              onFocus={closeMenus}
              onBlur={removeRecordFilterIfLeftEmpty}
            />
          ) : undefined
        }
      />
      <DropdownRoot
        dropdownId={pickerDropdownId}
        type="picker"
        onOpenChange={handlePickerOpenChange}
        onInteractOutside={handlePickerInteractOutside}
      >
        <DropdownContent
          anchor={menuAnchorElement}
          sideOffset={8}
          finalFocus={getFinalFocusElement}
          width={GenericDropdownContentWidth.Large}
          aria-label={t`${recordFilter.label} filter`}
        >
          {editableFilterChipOpenedSegment === 'field' && (
            <EditableFilterChipFieldMenu
              selectedFieldMetadataItemId={recordFilter.fieldMetadataId}
              onFieldSelect={handleFieldSelect}
            />
          )}
          {editableFilterChipOpenedSegment === 'operand' && (
            <EditableFilterChipOperandMenu
              recordFilter={recordFilter}
              onOperandSelect={handleOperandSelect}
            />
          )}
        </DropdownContent>
      </DropdownRoot>
      <Dropdown
        dropdownId={valueDropdownId}
        positionReference={menuAnchorElement}
        dropdownPlacement="bottom-start"
        dropdownOffset={{ y: 8 }}
        excludedClickOutsideIds={[valueDropdownId]}
        dropdownComponents={
          <EditableFilterChipDropdownContent recordFilterId={recordFilter.id} />
        }
        onClose={handleMenuClose}
      />
    </>
  );
};
