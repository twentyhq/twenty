import { MultiItemFieldCategorySlot } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldCategorySlot';
import { PhonesFieldMenuItem } from '@/object-record/record-field/ui/meta-types/input/components/PhonesFieldMenuItem';
import { PhonesFieldPhoneInput } from '@/object-record/record-field/ui/meta-types/input/components/PhonesFieldPhoneInput';
import { type MultiItemInputConfig } from '@/object-record/record-field/ui/meta-types/input/types/MultiItemInputConfig';
import { formatPhoneInput } from '@/object-record/record-field/ui/meta-types/input/utils/formatPhoneInput';
import { getMultiItemCategory } from '@/object-record/record-field/ui/meta-types/input/utils/getMultiItemCategory';
import { getPhoneText } from '@/object-record/record-field/ui/meta-types/input/utils/getPhoneText';
import { validatePhoneInput } from '@/object-record/record-field/ui/meta-types/input/utils/validatePhoneInput';
import { type PhoneRecord } from '@/object-record/record-field/ui/types/FieldMetadata';
import { useLingui } from '@lingui/react/macro';
import { type CountryCode } from 'libphonenumber-js';
import { type FieldMetadataCategoryOption } from 'twenty-shared/types';
import { isNonEmptyArray } from 'twenty-shared/utils';

export const usePhonesItemConfig = ({
  categories: nullableCategories,
  defaultCountry,
  placeholder,
}: {
  categories?: FieldMetadataCategoryOption[] | null;
  defaultCountry?: CountryCode;
  placeholder?: string;
}): MultiItemInputConfig<PhoneRecord> => {
  const { t } = useLingui();

  const categories = nullableCategories ?? [];
  const hasCategories = isNonEmptyArray(categories);

  return {
    getItemText: getPhoneText,
    getItemDetail: (item) => item?.category ?? null,
    formatInput: ({ input, existingItem, detail }) => ({
      ...formatPhoneInput({ input }),
      ...getMultiItemCategory({ categories, detail, existingItem }),
    }),
    validateInput: validatePhoneInput,
    renderInput: (input) => (
      <PhonesFieldPhoneInput
        ref={input.ref}
        autoFocus={input.autoFocus}
        hasBorder={input.hasBorder}
        hasError={input.hasError}
        spacing={input.spacing}
        placeholder={placeholder ?? t`Phone`}
        value={input.value}
        defaultCountry={defaultCountry}
        onBlur={input.onBlur}
        onChange={input.onChange}
        onEnter={input.onEnter}
        onEscape={input.onEscape}
        shouldPreventTabNavigation={input.shouldPreventTabNavigation}
        categoryPicker={
          hasCategories
            ? {
                dropdownId: input.categoryDropdownId,
                categories,
                category: input.detail,
                onCategoryChange: input.onDetailChange,
                inputRef: input.ref,
              }
            : undefined
        }
      />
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
      <PhonesFieldMenuItem
        dropdownId={dropdownId}
        showPrimaryIcon={showPrimaryIcon}
        showSetAsPrimaryButton={showSetAsPrimaryButton}
        phone={item}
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
      />
    ),
  };
};
