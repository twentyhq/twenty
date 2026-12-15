import { MultiItemFieldCategoryOptions } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldCategoryOptions';
import { StyledMultiItemFieldCategoryTrigger } from '@/object-record/record-field/ui/meta-types/input/components/StyledMultiItemFieldCategoryTrigger';
import { MultiItemFieldCategoryTriggerIcon } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldCategoryTriggerIcon';
import { keepEnterAwayFromFieldHotkeys } from '@/object-record/record-field/ui/meta-types/input/utils/keepEnterAwayFromFieldHotkeys';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { useLingui } from '@lingui/react/macro';
import { type RefObject } from 'react';
import { type FieldMetadataCategoryOption } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';

type MultiItemFieldCategorySelectProps = {
  dropdownId: string;
  categories: FieldMetadataCategoryOption[];
  value: string | null;
  onChange: (category: string | null) => void;
  inputRef: RefObject<HTMLInputElement | null>;
};

export const MultiItemFieldCategorySelect = ({
  dropdownId,
  categories,
  value,
  onChange,
  inputRef,
}: MultiItemFieldCategorySelectProps) => {
  const { t } = useLingui();

  const selectedCategory = categories.find(
    (category) => category.value === value,
  );

  return (
    <DropdownRoot dropdownId={dropdownId} type="picker">
      <Dropdown.Trigger
        render={
          <StyledMultiItemFieldCategoryTrigger
            type="button"
            hasSeparator={false}
          />
        }
        aria-label={
          isDefined(selectedCategory)
            ? t`Category: ${selectedCategory.label}`
            : t`Category`
        }
        onKeyDown={keepEnterAwayFromFieldHotkeys}
      >
        <MultiItemFieldCategoryTriggerIcon category={selectedCategory} />
      </Dropdown.Trigger>
      <DropdownContent
        side="bottom"
        align="start"
        sideOffset={4}
        // Back to the text input so Enter saves the item
        finalFocus={inputRef}
      >
        <MultiItemFieldCategoryOptions
          categories={categories}
          value={value}
          onChange={onChange}
        />
      </DropdownContent>
    </DropdownRoot>
  );
};
