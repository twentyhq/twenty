import { useLingui } from '@lingui/react/macro';
import { type FieldMetadataCategoryOption } from 'twenty-shared/types';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconCircleOff } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';

const NO_CATEGORY_IDENTIFIER = '__no-category__';

type MultiItemFieldCategoryOptionsProps = {
  categories: FieldMetadataCategoryOption[];
  value: string | null;
  onChange: (category: string | null) => void;
};

export const MultiItemFieldCategoryOptions = ({
  categories,
  value,
  onChange,
}: MultiItemFieldCategoryOptionsProps) => {
  const { t } = useLingui();
  const { getIcon } = useIcons();

  const selectedCategory = categories.find(
    (category) => category.value === value,
  );

  return (
    <Dropdown.SelectionGroup
      aria-label={t`Category`}
      value={selectedCategory?.value ?? NO_CATEGORY_IDENTIFIER}
      onValueChange={(selectedValue) =>
        onChange(
          selectedValue === NO_CATEGORY_IDENTIFIER ? null : selectedValue,
        )
      }
    >
      <Dropdown.Section scrollable>
        <Dropdown.OptionItem
          value={NO_CATEGORY_IDENTIFIER}
          indicator="check"
          startIcon={<IconCircleOff />}
        >
          {t`No category`}
        </Dropdown.OptionItem>
        {categories.map((category) => {
          const CategoryIcon = getIcon(category.icon);

          return (
            <Dropdown.OptionItem
              key={category.id}
              value={category.value}
              indicator="check"
              startIcon={<CategoryIcon />}
            >
              {category.label}
            </Dropdown.OptionItem>
          );
        })}
      </Dropdown.Section>
    </Dropdown.SelectionGroup>
  );
};
