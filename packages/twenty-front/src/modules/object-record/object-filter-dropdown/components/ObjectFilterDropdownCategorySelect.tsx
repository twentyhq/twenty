import { getFieldMetadataItemCategories } from '@/object-metadata/utils/getFieldMetadataItemCategories';
import { useApplyObjectFilterDropdownFilterValue } from '@/object-record/object-filter-dropdown/hooks/useApplyObjectFilterDropdownFilterValue';
import { fieldMetadataItemUsedInDropdownComponentSelector } from '@/object-record/object-filter-dropdown/states/fieldMetadataItemUsedInDropdownComponentSelector';
import { objectFilterDropdownCurrentRecordFilterComponentState } from '@/object-record/object-filter-dropdown/states/objectFilterDropdownCurrentRecordFilterComponentState';
import { getCategoryFilterDisplayValue } from '@/object-record/object-filter-dropdown/utils/getCategoryFilterDisplayValue';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import {
  arrayOfStringsOrVariablesSchema,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { useIcons } from 'twenty-ui/icon/provider';
import { normalizeSearchText } from 'twenty-ui/utilities';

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

  const normalizedSearchText = normalizeSearchText(searchText);

  const matchingCategories = categories.filter((category) =>
    normalizeSearchText(category.label).includes(normalizedSearchText),
  );

  const handleSelectedCategoryValuesChange = (categoryValues: string[]) => {
    const newSelectedCategoryValues = categories
      .map(({ value }) => value)
      .filter((value) => categoryValues.includes(value));

    applyObjectFilterDropdownFilterValue(
      isNonEmptyArray(newSelectedCategoryValues)
        ? JSON.stringify(newSelectedCategoryValues)
        : EMPTY_FILTER_VALUE,
      getCategoryFilterDisplayValue({
        categories,
        selectedCategoryValues: newSelectedCategoryValues,
      }),
    );
  };

  return (
    <>
      <Dropdown.Search
        autoFocus
        value={searchText}
        onValueChange={setSearchText}
        placeholder={t`Search category`}
        aria-label={t`Search category`}
      />
      <Dropdown.Separator />
      <Dropdown.Section scrollable>
        <Dropdown.SelectionGroup
          multiple
          aria-label={fieldMetadataItemUsedInFilterDropdown?.label}
          value={selectedCategoryValues}
          onValueChange={handleSelectedCategoryValuesChange}
        >
          {matchingCategories.map((category) => {
            const CategoryIcon = getIcon(category.icon);

            return (
              <Dropdown.OptionItem
                key={category.id}
                value={category.value}
                startIcon={<CategoryIcon />}
              >
                {category.label}
              </Dropdown.OptionItem>
            );
          })}
        </Dropdown.SelectionGroup>
        {!isNonEmptyArray(matchingCategories) && (
          <Dropdown.Empty>{t`No results`}</Dropdown.Empty>
        )}
      </Dropdown.Section>
    </>
  );
};
