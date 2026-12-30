import { getFilterValueDropdownContentWidth } from '@/object-record/object-filter-dropdown/utils/getFilterValueDropdownContentWidth';
import { getFilterValueDropdownType } from '@/object-record/object-filter-dropdown/utils/getFilterValueDropdownType';
import { useRecordFilterChipMenus } from '@/object-record/record-filter/hooks/useRecordFilterChipMenus';
import { getEmptyRecordFilterChipInput } from '@/object-record/record-filter/utils/getEmptyRecordFilterChipInput';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useStartRecordFilterInViewBar } from '@/views/hooks/useStartRecordFilterInViewBar';
import { type FocusEvent, type MouseEvent, useCallback, useState } from 'react';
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
import { useRemoveRecordFilter } from '@/object-record/record-filter/hooks/useRemoveRecordFilter';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { type RecordFilterChipSegment } from '@/object-record/record-filter/types/RecordFilterChipSegment';
import { isRecordFilterConsideredEmpty } from '@/object-record/record-filter/utils/isRecordFilterConsideredEmpty';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { useRunAfterClick } from '@/ui/utilities/pointer-event/hooks/useRunAfterClick';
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
    valueSegmentRef,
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
  const { closeDropdown } = useCloseDropdown();
  const { runAfterClick } = useRunAfterClick();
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

  const removeRecordFilterIfLeftEmpty = () =>
    runAfterClick(() => {
      const currentRecordFilter = getCurrentRecordFilter();

      if (
        isDefined(currentRecordFilter) &&
        !getIsAnyMenuOpen() &&
        document.activeElement?.id !== valueInputId &&
        isRecordFilterConsideredEmpty(currentRecordFilter)
      ) {
        removeRecordFilter({ recordFilterId: currentRecordFilter.id });
      }
    });

  const handleChipBlur = (event: FocusEvent<HTMLDivElement>) => {
    const isWindowBlur = event.target === document.activeElement;
    const isFocusStillInChip = event.currentTarget.contains(
      event.relatedTarget,
    );

    if (!isWindowBlur && !isFocusStillInChip) {
      removeRecordFilterIfLeftEmpty();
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

  const handleMenuOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      handleMenuClose();
    }
  };

  const handleMenuInteractOutside = (event: DropdownDismissEvent) => {
    if (isChipPress(event)) {
      event.preventDefault();
      return;
    }

    closeMenus();
    removeRecordFilterIfLeftEmpty();
  };

  const getPickerMenuFinalFocus = () => {
    if (getIsMenuOpen(valueDropdownId)) {
      return false;
    }

    return getEmptyRecordFilterChipInput(valueInputId) ?? menuAnchorElement;
  };

  const getValueMenuFinalFocus = () => {
    if (getIsMenuOpen(pickerDropdownId)) {
      return false;
    }

    return menuAnchorElement;
  };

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

    setSegmentElement(null);
    startRecordFilterInViewBar({
      fieldMetadataItem,
      recordFilterIdToReplace: recordFilter.id,
    });
    closeDropdown(pickerDropdownId);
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
        valueSegmentRef={valueSegmentRef}
        recordFilter={recordFilter}
        clickOutsideId={valueDropdownId}
        onRemove={handleRemove}
        onSegmentClick={handleSegmentClick}
        openedSegment={getOpenedSegment()}
        onBlur={isValueTypedInline ? handleChipBlur : undefined}
        valueInput={
          isValueTypedInline ? (
            <EditableFilterChipValueInput
              key={recordFilter.fieldMetadataId}
              recordFilter={recordFilter}
              onFocus={closeMenus}
            />
          ) : undefined
        }
      />
      <DropdownRoot
        dropdownId={pickerDropdownId}
        type="picker"
        onOpenChange={handleMenuOpenChange}
        onInteractOutside={handleMenuInteractOutside}
      >
        <DropdownContent
          anchor={menuAnchorElement}
          sideOffset={8}
          finalFocus={getPickerMenuFinalFocus}
          width={GenericDropdownContentWidth.Large}
          aria-label={t`${recordFilter.label} filter`}
        >
          {editableFilterChipOpenedSegment === 'field' && (
            <EditableFilterChipFieldMenu
              selectedFieldMetadataItemId={
                isDefined(recordFilter.relationTargetFieldMetadataId)
                  ? undefined
                  : recordFilter.fieldMetadataId
              }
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
      <DropdownRoot
        dropdownId={valueDropdownId}
        type={getFilterValueDropdownType(recordFilter.type)}
        onOpenChange={handleMenuOpenChange}
        onInteractOutside={handleMenuInteractOutside}
      >
        <DropdownContent
          anchor={menuAnchorElement}
          sideOffset={8}
          finalFocus={getValueMenuFinalFocus}
          width={getFilterValueDropdownContentWidth(recordFilter.type)}
          aria-label={t`${recordFilter.label} filter value`}
        >
          <EditableFilterChipDropdownContent recordFilterId={recordFilter.id} />
        </DropdownContent>
      </DropdownRoot>
    </>
  );
};
