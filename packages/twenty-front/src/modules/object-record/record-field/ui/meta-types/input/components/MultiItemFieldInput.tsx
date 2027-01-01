import { FieldInputEventContext } from '@/object-record/record-field/ui/contexts/FieldInputEventContext';
import { MultiItemFieldAddButton } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldAddButton';
import { MultiItemFieldEditedItem } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldEditedItem';
import { MultiItemFieldInputRow } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldInputRow';
import { MultiItemFieldList } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldList';
import { MultiItemFieldSaveButton } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldSaveButton';
import { MULTI_ITEM_FIELD_INPUT_DROPDOWN_ID_PREFIX } from '@/object-record/record-field/ui/meta-types/input/constants/MultiItemFieldInputDropdownClickOutsideId';
import { useMultiItemFieldDismiss } from '@/object-record/record-field/ui/meta-types/input/hooks/useMultiItemFieldDismiss';
import { useMultiItemInput } from '@/object-record/record-field/ui/meta-types/input/hooks/useMultiItemInput';
import { useMultiItemSearch } from '@/object-record/record-field/ui/meta-types/input/hooks/useMultiItemSearch';
import {
  type MultiItemInputConfig,
  type MultiItemInputRenderParams,
} from '@/object-record/record-field/ui/meta-types/input/types/MultiItemInputConfig';
import { computeUpdatedMultiItemFieldItems } from '@/object-record/record-field/ui/meta-types/input/utils/computeUpdatedMultiItemFieldItems';
import { recordFieldInputIsFieldInErrorComponentState } from '@/object-record/record-field/ui/states/recordFieldInputIsFieldInErrorComponentState';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { Fragment, useContext, useRef, useState } from 'react';
import { MULTI_ITEM_FIELD_DEFAULT_MAX_VALUES } from 'twenty-shared/constants';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { moveArrayItem } from '~/utils/array/moveArrayItem';
import { toSpliced } from '~/utils/array/toSpliced';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

type MultiItemFieldInputProps<TItem, TValue> = {
  items: TItem[];
  fieldName: string;
  maxNumberOfValues?: number | null;
  addButtonLabel: string;
  config: MultiItemInputConfig<TItem>;
  parseItems: (items: TItem[]) => TValue | undefined;
  onDraftValueChange: (value: TValue) => void;
};

export const MultiItemFieldInput = <TItem, TValue>({
  items,
  fieldName,
  maxNumberOfValues,
  addButtonLabel,
  config: {
    getItemText,
    getItemDetail = () => null,
    formatInput,
    validateInput,
    renderInput,
    renderInPlaceInput,
    renderItem,
  },
  parseItems,
  onDraftValueChange,
}: MultiItemFieldInputProps<TItem, TValue>) => {
  const { onEscape, onClickOutside, onEnter, onSubmit } = useContext(
    FieldInputEventContext,
  );

  const setRecordFieldInputIsFieldInError = useSetAtomComponentState(
    recordFieldInputIsFieldInErrorComponentState,
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const itemInputRef = useRef<HTMLInputElement>(null);

  const maxItemCount = maxNumberOfValues ?? MULTI_ITEM_FIELD_DEFAULT_MAX_VALUES;
  const isSingleItemMode = maxItemCount === 1;
  const isLimitReached = items.length >= maxItemCount;
  const hasItems = isNonEmptyArray(items);
  const dropdownIdPrefix = `${MULTI_ITEM_FIELD_INPUT_DROPDOWN_ID_PREFIX}-${fieldName}`;

  const [detailDraft, setDetailDraft] = useState(() =>
    isSingleItemMode ? getItemDetail(items[0]) : null,
  );

  const {
    isInputOpen,
    editedItemIndex,
    inputValue,
    hasError,
    startAddingItem: startAddingItemInput,
    startEditingItem: startEditingItemInput,
    closeInput,
    handleInputChange,
    validateInputValue,
  } = useMultiItemInput({
    items,
    getItemText,
    isInputInitiallyOpen: !hasItems || isSingleItemMode,
    initialEditedItemIndex: isSingleItemMode && hasItems ? 0 : null,
    validateInput,
    onHasErrorChange: (hasError) =>
      setRecordFieldInputIsFieldInError(hasError && !hasItems),
  });

  const {
    searchFilter,
    setSearchFilter,
    shouldShowSearch,
    filteredItemEntries,
  } = useMultiItemSearch({ items, getItemText });

  const isEditingItemInPlace = isDefined(editedItemIndex) && !isSingleItemMode;

  const startAddingItem = () => {
    setDetailDraft(null);
    startAddingItemInput();
  };

  const startEditingItem = (itemIndex: number) => {
    setDetailDraft(getItemDetail(items[itemIndex]));
    startEditingItemInput({ itemIndex });
  };

  const handleChange = (updatedItems: TItem[]) => {
    const nextValue = parseItems(updatedItems);

    if (isDefined(nextValue)) {
      onDraftValueChange(nextValue);
    }
  };

  const handleSubmit = (updatedItems: TItem[]) => {
    if (isDeeplyEqual(items, updatedItems)) {
      return;
    }

    onSubmit?.({ newValue: parseItems(updatedItems), skipClose: true });
  };

  const saveInputValue = () => {
    const sanitizedInput = validateInputValue();

    if (!isDefined(sanitizedInput)) {
      return null;
    }

    const updatedItems = computeUpdatedMultiItemFieldItems({
      sanitizedInput,
      items,
      editingIndex: editedItemIndex,
      singleItemMode: isSingleItemMode,
      formatInput: ({ input, itemIndex }) =>
        formatInput({
          input,
          existingItem: isDefined(itemIndex) ? items[itemIndex] : undefined,
          detail: detailDraft,
          isEditingItemInPlace,
        }),
    });

    handleChange(updatedItems);

    return updatedItems;
  };

  const handleInputEnter = () => {
    const updatedItems = saveInputValue();

    if (!isDefined(updatedItems)) {
      return;
    }

    if (isSingleItemMode) {
      onEnter?.({ newValue: parseItems(updatedItems) });
    } else {
      handleSubmit(updatedItems);
    }

    closeInput();
  };

  const handleAddClick = () => {
    if (isEditingItemInPlace) {
      const updatedItems = saveInputValue();

      if (!isDefined(updatedItems)) {
        return;
      }

      handleSubmit(updatedItems);
    }

    setSearchFilter('');
    startAddingItem();
  };

  const handleEscape = () => {
    onEscape?.({ newValue: parseItems(items) });
  };

  useMultiItemFieldDismiss({
    containerRef,
    onEscape: handleEscape,
    onClickOutside: (event) => {
      const updatedItems = isInputOpen ? saveInputValue() : items;

      if (!isDefined(updatedItems)) {
        return;
      }

      onClickOutside?.({ newValue: parseItems(updatedItems), event });
    },
  });

  const handleSetAsPrimary = (index: number) => {
    const updatedItems = moveArrayItem(items, { fromIndex: index, toIndex: 0 });

    if (isEditingItemInPlace) {
      closeInput();
    }

    handleChange(updatedItems);
    handleSubmit(updatedItems);
  };

  const handleDelete = (index: number) => {
    const updatedItems = toSpliced(items, index, 1);

    handleChange(updatedItems);
    handleSubmit(updatedItems);
    if (isNonEmptyArray(updatedItems)) {
      closeInput();
    } else {
      startAddingItem();
    }
  };

  const shouldShowItems =
    isNonEmptyArray(filteredItemEntries) && (!isSingleItemMode || !isInputOpen);
  const visibleItemEntries = shouldShowItems ? filteredItemEntries : undefined;
  const shouldShowInputInFooter = isInputOpen && !isEditingItemInPlace;
  const inputSpacing = hasItems && !isSingleItemMode ? 'compact' : 'default';

  const saveButton = hasItems ? (
    <MultiItemFieldSaveButton
      isAddingNewItem={!isDefined(editedItemIndex)}
      onClick={handleInputEnter}
    />
  ) : undefined;

  const inputRenderParams: MultiItemInputRenderParams = {
    ref: itemInputRef,
    autoFocus: true,
    spacing: inputSpacing,
    value: inputValue,
    hasBorder: hasItems && inputSpacing === 'default',
    hasError,
    shouldPreventTabNavigation: true,
    detail: detailDraft,
    categoryDropdownId: `${dropdownIdPrefix}-category`,
    onChange: handleInputChange,
    onDetailChange: setDetailDraft,
    onEnter: handleInputEnter,
    onEscape: handleEscape,
  };

  const itemInput = (
    <MultiItemFieldInputRow
      spacing={inputSpacing}
      hasPadding={shouldShowInputInFooter && shouldShowItems}
      rightComponent={saveButton}
    >
      {renderInput(inputRenderParams)}
    </MultiItemFieldInputRow>
  );

  return (
    <MultiItemFieldList
      ref={containerRef}
      hasItems={shouldShowItems}
      shouldShowSearch={shouldShowSearch && !isInputOpen}
      searchFilter={searchFilter}
      onSearchFilterChange={setSearchFilter}
      footerInput={shouldShowInputInFooter ? itemInput : undefined}
      addButton={
        !shouldShowInputInFooter && !isLimitReached ? (
          <MultiItemFieldAddButton
            label={addButtonLabel}
            onClick={handleAddClick}
          />
        ) : undefined
      }
    >
      {visibleItemEntries?.map(({ item, index }, position, entries) =>
        index === editedItemIndex && isEditingItemInPlace ? (
          <MultiItemFieldEditedItem
            key={index}
            hasSeparatorBefore={!isDefined(renderInPlaceInput) && position > 0}
            hasSeparatorAfter={position < entries.length - 1}
          >
            {isDefined(renderInPlaceInput)
              ? renderInPlaceInput({
                  ...inputRenderParams,
                  onEscape: undefined,
                  saveButton,
                })
              : itemInput}
          </MultiItemFieldEditedItem>
        ) : (
          <Fragment key={index}>
            {renderItem({
              item,
              dropdownId: `${dropdownIdPrefix}-${index}`,
              showPrimaryIcon: index === 0 && items.length > 1,
              showSetAsPrimaryButton: index > 0,
              onEdit: () => startEditingItem(index),
              onSetAsPrimary: () => handleSetAsPrimary(index),
              onDelete: () => handleDelete(index),
            })}
          </Fragment>
        ),
      )}
    </MultiItemFieldList>
  );
};
