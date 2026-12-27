import { getFieldMetadataItemCategories } from '@/object-metadata/utils/getFieldMetadataItemCategories';
import { useApplyObjectFilterDropdownFilterValue } from '@/object-record/object-filter-dropdown/hooks/useApplyObjectFilterDropdownFilterValue';
import { fieldMetadataItemUsedInDropdownComponentSelector } from '@/object-record/object-filter-dropdown/states/fieldMetadataItemUsedInDropdownComponentSelector';
import { objectFilterDropdownCurrentRecordFilterComponentState } from '@/object-record/object-filter-dropdown/states/objectFilterDropdownCurrentRecordFilterComponentState';
import { getCategoryFilterDisplayValue } from '@/object-record/object-filter-dropdown/utils/getCategoryFilterDisplayValue';
import { DropdownMenuItemsContainer } from '@/ui/layout/dropdown/components/DropdownMenuItemsContainer';
import { DropdownMenuSearchInput } from '@/ui/layout/dropdown/components/DropdownMenuSearchInput';
import { DropdownMenuSeparator } from '@/ui/layout/dropdown/components/DropdownMenuSeparator';
import { LegacyDropdownContent } from '@/ui/layout/dropdown/components/LegacyDropdownContent';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useLingui } from '@lingui/react/macro';
import { type ChangeEvent, useState } from 'react';
import { type FieldMetadataCategoryOption } from 'twenty-shared/types';
import {
  arrayOfStringsOrVariablesSchema,
  isDefined,
} from 'twenty-shared/utils';
import { ListItemButton } from 'twenty-ui/components/navigation';
import { useIcons } from 'twenty-ui/icon/provider';
import { ListItem } from 'twenty-ui/primitives/navigation';

const EMPTY_FILTER_VALUE = '[]';

export const ObjectFilterDropdownCategorySelect = () => {
  const { t } = useLingui();
  const { getIcon } = useIcons();
  const [searchText, setSearchText] = useState('');

  const objectFilterDropdownCurrentRecordFilter = useAtomComponentStateValue(
    objectFilterDropdownCurrentRecordFilterComponentState,
  );

  const fieldMetadataItemUsedInFilterDropdown = useAtomComponentSelectorValue(
    fieldMetadataItemUsedInDropdownComponentSelector,
  );

  const { applyObjectFilterDropdownFilterValue } =
    useApplyObjectFilterDropdownFilterValue();

  const categories = isDefined(fieldMetadataItemUsedInFilterDropdown)
    ? getFieldMetadataItemCategories(fieldMetadataItemUsedInFilterDropdown)
    : [];

  const selectedCategoryValues =
    arrayOfStringsOrVariablesSchema.safeParse(
      objectFilterDropdownCurrentRecordFilter?.value ?? '',
    ).data ?? [];

  const matchingCategories = categories.filter((category) =>
    category.label.toLowerCase().includes(searchText.toLowerCase()),
  );

  const handleCategoryToggle = ({
    category,
    isSelected,
  }: {
    category: FieldMetadataCategoryOption;
    isSelected: boolean;
  }) => {
    const newSelectedCategoryValues = categories
      .map(({ value }) => value)
      .filter((value) =>
        value === category.value
          ? isSelected
          : selectedCategoryValues.includes(value),
      );

    applyObjectFilterDropdownFilterValue(
      newSelectedCategoryValues.length > 0
        ? JSON.stringify(newSelectedCategoryValues)
        : EMPTY_FILTER_VALUE,
      getCategoryFilterDisplayValue({
        categories,
        selectedCategoryValues: newSelectedCategoryValues,
      }),
    );
  };

  return (
    <LegacyDropdownContent
      widthInPixels={GenericDropdownContentWidth.ExtraLarge}
    >
      <DropdownMenuSearchInput
        autoFocus
        type="text"
        value={searchText}
        placeholder={t`Search category`}
        onChange={(event: ChangeEvent<HTMLInputElement>) => {
          setSearchText(event.target.value);
        }}
      />
      <DropdownMenuSeparator />
      <DropdownMenuItemsContainer isMultiSelect hasMaxHeight>
        {matchingCategories.map((category) => {
          const isSelected = selectedCategoryValues.includes(category.value);
          const CategoryIcon = getIcon(category.icon);

          return (
            <ListItemButton
              key={category.id}
              role="option"
              aria-selected={isSelected}
              selected={isSelected}
              indicator="checkbox"
              onClick={() =>
                handleCategoryToggle({ category, isSelected: !isSelected })
              }
              startIcon={<CategoryIcon />}
            >
              {category.label}
            </ListItemButton>
          );
        })}
        {matchingCategories.length === 0 && (
          <ListItem disabled>{t`No results`}</ListItem>
        )}
      </DropdownMenuItemsContainer>
    </LegacyDropdownContent>
  );
};
