import { EmailsFieldMenuItem } from '@/object-record/record-field/ui/meta-types/input/components/EmailsFieldMenuItem';
import { MultiItemFieldCategorySelect } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldCategorySelect';
import { MultiItemFieldCategorySlot } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldCategorySlot';
import { MultiItemFieldTextInput } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldTextInput';
import { type EmailRecord } from '@/object-record/record-field/ui/meta-types/input/types/EmailRecord';
import { type MultiItemInputConfig } from '@/object-record/record-field/ui/meta-types/input/types/MultiItemInputConfig';
import { getMultiItemCategory } from '@/object-record/record-field/ui/meta-types/input/utils/getMultiItemCategory';
import { validateEmailInput } from '@/object-record/record-field/ui/meta-types/input/utils/validateEmailInput';
import { useLingui } from '@lingui/react/macro';
import { type FieldMetadataCategoryOption } from 'twenty-shared/types';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { useCopyToClipboard } from '~/hooks/useCopyToClipboard';

export const useEmailsItemConfig = ({
  categories: nullableCategories,
  placeholder,
}: {
  categories?: FieldMetadataCategoryOption[] | null;
  placeholder?: string;
}): MultiItemInputConfig<EmailRecord> => {
  const { t } = useLingui();
  const { copyToClipboard } = useCopyToClipboard();

  const categories = nullableCategories ?? [];
  const hasCategories = isNonEmptyArray(categories);

  return {
    getItemText: ({ email }) => email,
    getItemDetail: (item) => item?.category ?? null,
    formatInput: ({ input, existingItem, detail }) => ({
      email: input,
      ...getMultiItemCategory({ categories, detail, existingItem }),
    }),
    validateInput: validateEmailInput,
    renderInput: (input) => (
      <>
        {hasCategories && (
          <MultiItemFieldCategorySelect
            dropdownId={input.categoryDropdownId}
            categories={categories}
            value={input.detail}
            onChange={input.onDetailChange}
            inputRef={input.ref}
          />
        )}
        <MultiItemFieldTextInput
          ref={input.ref}
          autoFocus={input.autoFocus}
          spacing={input.spacing}
          placeholder={placeholder ?? t`Email`}
          value={input.value}
          hasError={input.hasError}
          onBlur={input.onBlur}
          onChange={input.onChange}
          onEnter={input.onEnter}
          onEscape={input.onEscape}
          shouldPreventTabNavigation={input.shouldPreventTabNavigation}
        />
      </>
    ),
    renderItem: ({
      item,
      dropdownId,
      showPrimaryIcon,
      showSetAsPrimaryButton,
      onEdit,
      onSetAsPrimary,
      onDelete,
    }) => (
      <EmailsFieldMenuItem
        dropdownId={dropdownId}
        showPrimaryIcon={showPrimaryIcon}
        showSetAsPrimaryButton={showSetAsPrimaryButton}
        showCopyButton={true}
        email={item.email}
        LeftComponent={
          hasCategories ? (
            <MultiItemFieldCategorySlot
              category={categories.find(({ value }) => value === item.category)}
            />
          ) : undefined
        }
        onEdit={onEdit}
        onSetAsPrimary={onSetAsPrimary}
        onDelete={onDelete}
        onCopy={(email) => copyToClipboard(email, t`Email copied to clipboard`)}
      />
    ),
  };
};
