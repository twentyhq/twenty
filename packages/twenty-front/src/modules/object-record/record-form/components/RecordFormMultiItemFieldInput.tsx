import { MultiItemFieldEditedItem } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldEditedItem';
import { MultiItemFieldInputRow } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldInputRow';
import { MultiItemFieldSaveButton } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldSaveButton';
import { useMultiItemInput } from '@/object-record/record-field/ui/meta-types/input/hooks/useMultiItemInput';
import {
  type MultiItemDetail,
  type MultiItemInputConfig,
  type MultiItemInputRenderParams,
} from '@/object-record/record-field/ui/meta-types/input/types/MultiItemInputConfig';
import { computeUpdatedMultiItemFieldItems } from '@/object-record/record-field/ui/meta-types/input/utils/computeUpdatedMultiItemFieldItems';
import { recordFieldInputIsFieldInErrorComponentState } from '@/object-record/record-field/ui/states/recordFieldInputIsFieldInErrorComponentState';
import { RecordFormMultiItemList } from '@/object-record/record-form/components/RecordFormMultiItemList';
import { getRecordFormItemIndexAfterSave } from '@/object-record/record-form/utils/getRecordFormItemIndexAfterSave';
import { FormFieldInputContainer } from '@/ui/input/components/FormFieldInputContainer';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { isNonEmptyString } from '@sniptt/guards';
import { Fragment, useId, useRef, useState } from 'react';
import { MULTI_ITEM_FIELD_DEFAULT_MAX_VALUES } from 'twenty-shared/constants';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Field } from 'twenty-ui/primitives/input';
import { moveArrayItem } from '~/utils/array/moveArrayItem';
import { toSpliced } from '~/utils/array/toSpliced';

type RecordFormMultiItemFieldInputProps<TItem> = {
  label?: string;
  defaultItems: TItem[];
  maxNumberOfValues?: number | null;
  errorMessage?: string;
  config: MultiItemInputConfig<TItem>;
  onItemsChange: (items: TItem[]) => void;
};

export const RecordFormMultiItemFieldInput = <TItem,>({
  label,
  defaultItems,
  maxNumberOfValues,
  errorMessage,
  config: {
    getItemText,
    getItemDetail = () => null,
    formatInput,
    validateInput,
    renderInput,
    renderInPlaceInput,
    renderItem,
  },
  onItemsChange,
}: RecordFormMultiItemFieldInputProps<TItem>) => {
  const instanceId = useId();

  const setRecordFieldInputIsFieldInError = useSetAtomComponentState(
    recordFieldInputIsFieldInErrorComponentState,
  );

  const maxItemCount = maxNumberOfValues ?? MULTI_ITEM_FIELD_DEFAULT_MAX_VALUES;
  const isSingleItemMode = maxItemCount === 1;

  const [savedItems, setSavedItems] = useState(defaultItems);
  const [detailDraft, setDetailDraft] = useState(() =>
    isSingleItemMode ? getItemDetail(savedItems[0]) : null,
  );
  const [shouldFocusInput, setShouldFocusInput] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const [isInvalidInputLeft, setIsInvalidInputLeft] = useState(false);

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
    items: savedItems,
    getItemText,
    isInputInitiallyOpen: isSingleItemMode || savedItems.length < maxItemCount,
    initialEditedItemIndex:
      isSingleItemMode && savedItems.length > 0 ? 0 : null,
    validateInput,
  });

  const isEditingItemInPlace = isDefined(editedItemIndex) && !isSingleItemMode;

  const startEditingItem = ({
    itemIndex,
    currentItems,
  }: {
    itemIndex: number;
    currentItems: TItem[];
  }) => {
    setDetailDraft(getItemDetail(currentItems[itemIndex]));
    startEditingItemInput({ itemIndex, currentItems });
  };

  const openNextInput = (items: TItem[]) => {
    if (isSingleItemMode && isNonEmptyArray(items)) {
      startEditingItem({ itemIndex: 0, currentItems: items });
      return;
    }

    if (items.length < maxItemCount) {
      setDetailDraft(null);
      startAddingItemInput();
      return;
    }

    closeInput();
  };

  const getItemsWithInput = ({
    sanitizedInput,
    detail = detailDraft,
  }: {
    sanitizedInput: string;
    detail?: MultiItemDetail;
  }) =>
    computeUpdatedMultiItemFieldItems({
      sanitizedInput,
      items: savedItems,
      editingIndex: isSingleItemMode ? 0 : editedItemIndex,
      singleItemMode: isSingleItemMode,
      formatInput: ({ input, itemIndex }) =>
        formatInput({
          input,
          existingItem: isDefined(itemIndex)
            ? savedItems[itemIndex]
            : undefined,
          detail,
          isEditingItemInPlace,
        }),
    });

  const isInputValueValid = (value: string) => {
    const sanitizedInput = value.trim();

    return (
      !isNonEmptyString(sanitizedInput) ||
      !isDefined(validateInput) ||
      validateInput(sanitizedInput).isValid
    );
  };

  const saveItems = (items: TItem[]) => {
    setSavedItems(items);
    setIsInvalidInputLeft(false);
    setRecordFieldInputIsFieldInError(false);
    onItemsChange(items);
  };

  const sendItemsWithInput = ({
    input,
    detail,
  }: {
    input: string;
    detail?: MultiItemDetail;
  }) => {
    const isValid = isInputValueValid(input);

    setRecordFieldInputIsFieldInError(!isValid);
    onItemsChange(
      isValid
        ? getItemsWithInput({ sanitizedInput: input.trim(), detail })
        : savedItems,
    );
  };

  const handleTyping = (value: string) => {
    handleInputChange(value);
    setIsInvalidInputLeft(false);
    sendItemsWithInput({ input: value });
  };

  const handleDetailChange = (detail: MultiItemDetail) => {
    setDetailDraft(detail);

    const sanitizedInput = inputValue.trim();

    if (isNonEmptyString(sanitizedInput) && isInputValueValid(sanitizedInput)) {
      onItemsChange(getItemsWithInput({ sanitizedInput, detail }));
    }
  };

  const handleInPlaceDetailChange = (detail: MultiItemDetail) => {
    setDetailDraft(detail);
    sendItemsWithInput({ input: inputValue, detail });
  };

  const saveInputValue = () => {
    const sanitizedInput = validateInputValue();

    if (!isDefined(sanitizedInput)) {
      return null;
    }

    const updatedItems = getItemsWithInput({ sanitizedInput });

    saveItems(updatedItems);

    return updatedItems;
  };

  const handleEnter = () => {
    const updatedItems = saveInputValue();

    if (!isDefined(updatedItems) || isSingleItemMode) {
      return;
    }

    setShouldFocusInput(true);
    openNextInput(updatedItems);
    inputRef.current?.focus();
  };

  const handleEscape = () => {
    saveItems(savedItems);
    openNextInput(savedItems);
  };

  const saveInputValueBeforeRowAction = (itemIndex: number) => {
    const updatedItems = saveInputValue();

    if (!isDefined(updatedItems)) {
      return null;
    }

    const hasRemovedEditedItem = updatedItems.length < savedItems.length;

    return {
      updatedItems,
      itemIndexAfterSave: getRecordFormItemIndexAfterSave({
        itemIndex,
        removedItemIndex: hasRemovedEditedItem ? editedItemIndex : null,
      }),
    };
  };

  const handleEdit = (index: number) => {
    const saveResult = saveInputValueBeforeRowAction(index);

    if (!isDefined(saveResult)) {
      return;
    }

    setShouldFocusInput(true);
    if (isDefined(saveResult.itemIndexAfterSave)) {
      startEditingItem({
        itemIndex: saveResult.itemIndexAfterSave,
        currentItems: saveResult.updatedItems,
      });
      return;
    }

    openNextInput(saveResult.updatedItems);
  };

  const updateItems = (
    index: number,
    getUpdatedItems: (items: TItem[], itemIndex: number) => TItem[],
  ) => {
    const saveResult = saveInputValueBeforeRowAction(index);

    if (!isDefined(saveResult)) {
      return;
    }

    const updatedItems = isDefined(saveResult.itemIndexAfterSave)
      ? getUpdatedItems(saveResult.updatedItems, saveResult.itemIndexAfterSave)
      : saveResult.updatedItems;

    saveItems(updatedItems);
    openNextInput(updatedItems);
  };

  const isInputValueInvalid = hasError || isInvalidInputLeft;
  const shouldShowItems = !isSingleItemMode && isNonEmptyArray(savedItems);
  const visibleItems = shouldShowItems ? savedItems : undefined;
  const shouldShowInputInFooter = isInputOpen && !isEditingItemInPlace;
  const inputSpacing = shouldShowItems ? 'compact' : 'default';

  const saveButton = isSingleItemMode ? undefined : (
    <MultiItemFieldSaveButton
      isAddingNewItem={!isDefined(editedItemIndex)}
      onClick={handleEnter}
    />
  );

  const inputRenderParams: MultiItemInputRenderParams = {
    ref: inputRef,
    autoFocus: shouldFocusInput,
    spacing: inputSpacing,
    hasBorder: false,
    hasError: false,
    shouldPreventTabNavigation: false,
    value: inputValue,
    detail: detailDraft,
    categoryDropdownId: `${instanceId}-category`,
    onChange: handleTyping,
    onDetailChange: handleDetailChange,
    onEnter: handleEnter,
    onEscape: handleEscape,
    onBlur: () => setIsInvalidInputLeft(!isInputValueValid(inputValue)),
  };

  const itemInput = (
    <MultiItemFieldInputRow
      spacing={inputSpacing}
      hasPadding={shouldShowItems && shouldShowInputInFooter}
      rightComponent={saveButton}
    >
      {renderInput(inputRenderParams)}
    </MultiItemFieldInputRow>
  );

  return (
    <FormFieldInputContainer>
      {isNonEmptyString(label) ? <Field.Label>{label}</Field.Label> : null}
      <RecordFormMultiItemList
        hasError={isInputValueInvalid}
        footer={shouldShowInputInFooter ? itemInput : undefined}
      >
        {visibleItems?.map((item, index) =>
          index === editedItemIndex && isEditingItemInPlace ? (
            <MultiItemFieldEditedItem
              key={index}
              hasSeparatorBefore={!isDefined(renderInPlaceInput) && index > 0}
              hasSeparatorAfter={index < savedItems.length - 1}
            >
              {isDefined(renderInPlaceInput)
                ? renderInPlaceInput({
                    ...inputRenderParams,
                    hasError: isInputValueInvalid,
                    onDetailChange: handleInPlaceDetailChange,
                    saveButton,
                  })
                : itemInput}
            </MultiItemFieldEditedItem>
          ) : (
            <Fragment key={index}>
              {renderItem({
                item,
                dropdownId: `${instanceId}-${index}`,
                showPrimaryIcon: index === 0 && savedItems.length > 1,
                showSetAsPrimaryButton: index > 0,
                onEdit: () => handleEdit(index),
                onSetAsPrimary: () =>
                  updateItems(index, (items, itemIndex) =>
                    moveArrayItem(items, { fromIndex: itemIndex, toIndex: 0 }),
                  ),
                onDelete: () =>
                  updateItems(index, (items, itemIndex) =>
                    toSpliced(items, itemIndex, 1),
                  ),
              })}
            </Fragment>
          ),
        )}
      </RecordFormMultiItemList>
      {isInputValueInvalid ? (
        <Field.Error match role="alert">
          {errorMessage}
        </Field.Error>
      ) : null}
    </FormFieldInputContainer>
  );
};
