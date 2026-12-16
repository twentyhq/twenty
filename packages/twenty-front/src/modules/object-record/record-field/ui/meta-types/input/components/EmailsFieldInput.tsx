import { FieldInputEventContext } from '@/object-record/record-field/ui/contexts/FieldInputEventContext';
import { useEmailsField } from '@/object-record/record-field/ui/meta-types/hooks/useEmailsField';
import { EmailsFieldMenuItem } from '@/object-record/record-field/ui/meta-types/input/components/EmailsFieldMenuItem';
import { MultiItemFieldCategorySlot } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldCategorySlot';
import { MultiItemFieldCategorySelect } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldCategorySelect';
import { MultiItemFieldAddButton } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldAddButton';
import { MultiItemFieldEditedItem } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldEditedItem';
import { MultiItemFieldInputRow } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldInputRow';
import { MultiItemFieldList } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldList';
import { MultiItemFieldSaveButton } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldSaveButton';
import { MultiItemFieldTextInput } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldTextInput';
import { MULTI_ITEM_FIELD_INPUT_DROPDOWN_ID_PREFIX } from '@/object-record/record-field/ui/meta-types/input/constants/MultiItemFieldInputDropdownClickOutsideId';
import { useMultiItemFieldDismiss } from '@/object-record/record-field/ui/meta-types/input/hooks/useMultiItemFieldDismiss';
import { useMultiItemInput } from '@/object-record/record-field/ui/meta-types/input/hooks/useMultiItemInput';
import { useMultiItemSearch } from '@/object-record/record-field/ui/meta-types/input/hooks/useMultiItemSearch';
import { type EmailRecord } from '@/object-record/record-field/ui/meta-types/input/types/EmailRecord';
import { createEmailsFromFieldValue } from '@/object-record/record-field/ui/meta-types/input/utils/createEmailsFromFieldValue';
import { computeUpdatedMultiItemFieldItems } from '@/object-record/record-field/ui/meta-types/input/utils/computeUpdatedMultiItemFieldItems';
import { type MultiItemFieldInputSpacing } from '@/object-record/record-field/ui/meta-types/input/types/MultiItemFieldInputSpacing';
import { recordFieldInputIsFieldInErrorComponentState } from '@/object-record/record-field/ui/states/recordFieldInputIsFieldInErrorComponentState';
import { type FieldEmailsValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { emailsFieldValueSchema } from '@/object-record/record-field/ui/validation-schemas/emailsFieldValueSchema';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useLingui } from '@lingui/react/macro';
import { useContext, useMemo, useRef, useState } from 'react';
import { MULTI_ITEM_FIELD_DEFAULT_MAX_VALUES } from 'twenty-shared/constants';
import { emailSchema, isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { useCopyToClipboard } from '~/hooks/useCopyToClipboard';
import { moveArrayItem } from '~/utils/array/moveArrayItem';
import { toSpliced } from '~/utils/array/toSpliced';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

const getEmailText = ({ email }: EmailRecord) => email;

const validateEmail = (input: string) => ({
  isValid: emailSchema.safeParse(input).success,
  errorMessage: '',
});

export const EmailsFieldInput = () => {
  const { setDraftValue, draftValue, fieldDefinition } = useEmailsField();
  const { copyToClipboard } = useCopyToClipboard();
  const { t } = useLingui();

  const { onEscape, onClickOutside, onEnter, onSubmit } = useContext(
    FieldInputEventContext,
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const itemInputRef = useRef<HTMLInputElement>(null);

  const emails = useMemo<EmailRecord[]>(
    () => createEmailsFromFieldValue(draftValue),
    [draftValue],
  );

  const categories = fieldDefinition.metadata.settings?.categories ?? [];
  const hasCategories = isNonEmptyArray(categories);

  const findCategory = (categoryValue?: string | null) =>
    categories.find((category) => category.value === categoryValue);

  const parseArrayToEmailsValue = (emails: EmailRecord[]) => {
    const [nextPrimaryEmail, ...nextAdditionalEmails] = emails;
    const additionalEmailCategories = Object.fromEntries(
      nextAdditionalEmails.flatMap(({ email, category }) =>
        isDefined(category) ? [[email, category]] : [],
      ),
    );

    const nextValue: FieldEmailsValue = {
      primaryEmail: nextPrimaryEmail?.email ?? '',
      primaryEmailCategory: nextPrimaryEmail?.category ?? null,
      additionalEmails: nextAdditionalEmails.map(({ email }) => email),
      additionalEmailCategories:
        Object.keys(additionalEmailCategories).length > 0
          ? additionalEmailCategories
          : null,
    };

    const parseResponse = emailsFieldValueSchema.safeParse(nextValue);

    if (parseResponse.success) {
      return parseResponse.data;
    }
  };

  const handleChange = (updatedEmails: EmailRecord[]) => {
    const nextValue = parseArrayToEmailsValue(updatedEmails);

    if (isDefined(nextValue)) {
      setDraftValue(nextValue);
    }
  };

  const handleSubmit = (updatedEmails: EmailRecord[]) => {
    if (isDeeplyEqual(emails, updatedEmails)) {
      return;
    }

    onSubmit?.({
      newValue: parseArrayToEmailsValue(updatedEmails),
      skipClose: true,
    });
  };

  const setRecordFieldInputIsFieldInError = useSetAtomComponentState(
    recordFieldInputIsFieldInErrorComponentState,
  );

  const maxNumberOfValues =
    fieldDefinition.metadata.settings?.maxNumberOfValues ??
    MULTI_ITEM_FIELD_DEFAULT_MAX_VALUES;
  const isSingleItemMode = maxNumberOfValues === 1;
  const isLimitReached = emails.length >= maxNumberOfValues;

  const [categoryDraft, setCategoryDraft] = useState<string | null>(() =>
    isSingleItemMode ? (emails[0]?.category ?? null) : null,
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
    items: emails,
    getItemText: getEmailText,
    isInputInitiallyOpen: emails.length === 0 || isSingleItemMode,
    initialEditedItemIndex: isSingleItemMode && emails.length > 0 ? 0 : null,
    validateInput: validateEmail,
    onHasErrorChange: (hasError) =>
      setRecordFieldInputIsFieldInError(hasError && emails.length === 0),
  });

  const {
    searchFilter,
    setSearchFilter,
    shouldShowSearch,
    filteredItemEntries,
  } = useMultiItemSearch({ items: emails, getItemText: getEmailText });

  const isEditingItemInPlace = isDefined(editedItemIndex) && !isSingleItemMode;

  const startAddingItem = () => {
    setCategoryDraft(null);
    startAddingItemInput();
  };

  const startEditingItem = ({ itemIndex }: { itemIndex: number }) => {
    setCategoryDraft(emails[itemIndex]?.category ?? null);
    startEditingItemInput({ itemIndex });
  };

  const getSavedCategory = (itemIndex?: number) => {
    if (hasCategories) {
      return categoryDraft;
    }

    if (!isDefined(itemIndex)) {
      return null;
    }

    return emails[itemIndex]?.category;
  };

  const saveInputValue = () => {
    const sanitizedInput = validateInputValue();

    if (!isDefined(sanitizedInput)) {
      return null;
    }

    const updatedEmails = computeUpdatedMultiItemFieldItems({
      sanitizedInput,
      items: emails,
      editingIndex: editedItemIndex,
      singleItemMode: isSingleItemMode,
      formatInput: ({ input, itemIndex }): EmailRecord => {
        const category = getSavedCategory(itemIndex);

        return { email: input, ...(isDefined(category) && { category }) };
      },
    });

    handleChange(updatedEmails);

    return updatedEmails;
  };

  const handleInputEnter = () => {
    const updatedEmails = saveInputValue();

    if (!isDefined(updatedEmails)) {
      return;
    }

    if (isSingleItemMode) {
      onEnter?.({ newValue: parseArrayToEmailsValue(updatedEmails) });
    } else {
      handleSubmit(updatedEmails);
    }

    closeInput();
  };

  const handleAddClick = () => {
    if (isEditingItemInPlace) {
      const updatedEmails = saveInputValue();

      if (!isDefined(updatedEmails)) {
        return;
      }

      handleSubmit(updatedEmails);
    }

    setSearchFilter('');
    startAddingItem();
  };

  const handleEscape = () => {
    onEscape?.({ newValue: parseArrayToEmailsValue(emails) });
  };

  useMultiItemFieldDismiss({
    containerRef,
    onEscape: handleEscape,
    onClickOutside: (event) => {
      const updatedEmails = isInputOpen ? saveInputValue() : emails;

      if (!isDefined(updatedEmails)) {
        return;
      }

      onClickOutside?.({
        newValue: parseArrayToEmailsValue(updatedEmails),
        event,
      });
    },
  });

  const handleSetAsPrimary = (index: number) => {
    const updatedEmails = moveArrayItem(emails, {
      fromIndex: index,
      toIndex: 0,
    });

    if (isEditingItemInPlace) {
      closeInput();
    }

    handleChange(updatedEmails);
    handleSubmit(updatedEmails);
  };

  const handleDelete = (index: number) => {
    const updatedEmails = toSpliced(emails, index, 1);

    handleChange(updatedEmails);
    handleSubmit(updatedEmails);
    if (isNonEmptyArray(updatedEmails)) {
      closeInput();
    } else {
      startAddingItem();
    }
  };

  const handleCopy = (email: string) => {
    copyToClipboard(email, t`Email copied to clipboard`);
  };

  const shouldShowItems =
    isNonEmptyArray(filteredItemEntries) && (!isSingleItemMode || !isInputOpen);
  const visibleItemEntries = shouldShowItems ? filteredItemEntries : undefined;
  const shouldShowInputInFooter = isInputOpen && !isEditingItemInPlace;
  const inputSpacing: MultiItemFieldInputSpacing =
    isNonEmptyArray(emails) && !isSingleItemMode ? 'compact' : 'default';

  const itemInput = (
    <MultiItemFieldInputRow
      spacing={inputSpacing}
      hasPadding={shouldShowInputInFooter && shouldShowItems}
      rightComponent={
        isNonEmptyArray(emails) ? (
          <MultiItemFieldSaveButton
            isAddingNewItem={!isDefined(editedItemIndex)}
            onClick={handleInputEnter}
          />
        ) : undefined
      }
    >
      {hasCategories && (
        <MultiItemFieldCategorySelect
          dropdownId={`${MULTI_ITEM_FIELD_INPUT_DROPDOWN_ID_PREFIX}-${fieldDefinition.metadata.fieldName}-category`}
          categories={categories}
          value={categoryDraft}
          onChange={setCategoryDraft}
          inputRef={itemInputRef}
        />
      )}
      <MultiItemFieldTextInput
        ref={itemInputRef}
        autoFocus
        spacing={inputSpacing}
        placeholder={t`Email`}
        value={inputValue}
        hasError={hasError}
        onChange={handleInputChange}
        onEnter={handleInputEnter}
        onEscape={handleEscape}
        shouldPreventTabNavigation
      />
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
            label={t`Add Email`}
            onClick={handleAddClick}
          />
        ) : undefined
      }
    >
      {visibleItemEntries?.map(({ item, index }, position, entries) =>
        index === editedItemIndex && isEditingItemInPlace ? (
          <MultiItemFieldEditedItem
            key={index}
            hasSeparatorBefore={position > 0}
            hasSeparatorAfter={position < entries.length - 1}
          >
            {itemInput}
          </MultiItemFieldEditedItem>
        ) : (
          <EmailsFieldMenuItem
            key={index}
            dropdownId={`${MULTI_ITEM_FIELD_INPUT_DROPDOWN_ID_PREFIX}-${fieldDefinition.metadata.fieldName}-${index}`}
            showPrimaryIcon={index === 0 && emails.length > 1}
            showSetAsPrimaryButton={index > 0}
            showCopyButton={true}
            email={item.email}
            LeftComponent={
              hasCategories ? (
                <MultiItemFieldCategorySlot
                  category={findCategory(item.category)}
                />
              ) : undefined
            }
            onEdit={() => startEditingItem({ itemIndex: index })}
            onSetAsPrimary={() => handleSetAsPrimary(index)}
            onDelete={() => handleDelete(index)}
            onCopy={handleCopy}
          />
        ),
      )}
    </MultiItemFieldList>
  );
};
