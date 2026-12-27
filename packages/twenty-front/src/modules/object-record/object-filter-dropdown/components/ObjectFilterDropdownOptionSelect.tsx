import { fieldMetadataItemByIdSelector } from '@/object-metadata/states/fieldMetadataItemByIdSelector';
import { useApplyObjectFilterDropdownFilterValue } from '@/object-record/object-filter-dropdown/hooks/useApplyObjectFilterDropdownFilterValue';
import { useOptionsForSelect } from '@/object-record/object-filter-dropdown/hooks/useOptionsForSelect';
import { filterValueFieldMetadataItemUsedInDropdownComponentSelector } from '@/object-record/object-filter-dropdown/states/filterValueFieldMetadataItemUsedInDropdownComponentSelector';
import { objectFilterDropdownCurrentRecordFilterComponentState } from '@/object-record/object-filter-dropdown/states/objectFilterDropdownCurrentRecordFilterComponentState';
import { objectFilterDropdownSearchInputComponentState } from '@/object-record/object-filter-dropdown/states/objectFilterDropdownSearchInputComponentState';
import { filterSelectableFieldOptions } from '@/object-record/record-field/ui/utils/filterSelectableFieldOptions';
import { SelectOptionDescriptionTooltip } from '@/ui/input/components/SelectOptionDescriptionTooltip';
import { SelectOptionDescriptionTooltipProvider } from '@/ui/input/components/SelectOptionDescriptionTooltipProvider';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { MAX_OPTIONS_TO_DISPLAY } from 'twenty-shared/constants';
import { isDefined, isNonEmptyArray, parseJson } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { Tag } from 'twenty-ui/primitives/data-display';
import { normalizeSearchText } from 'twenty-ui/utilities';
import { z } from 'zod';

export const EMPTY_FILTER_VALUE = '';

export const ObjectFilterDropdownOptionSelect = () => {
  const { t } = useLingui();
  const filterValueFieldMetadataItem = useAtomComponentSelectorValue(
    filterValueFieldMetadataItemUsedInDropdownComponentSelector,
  );

  const objectFilterDropdownSearchInput = useAtomComponentStateValue(
    objectFilterDropdownSearchInputComponentState,
  );

  const setObjectFilterDropdownSearchInput = useSetAtomComponentState(
    objectFilterDropdownSearchInputComponentState,
  );

  const objectFilterDropdownCurrentRecordFilter = useAtomComponentStateValue(
    objectFilterDropdownCurrentRecordFilterComponentState,
  );

  const { applyObjectFilterDropdownFilterValue } =
    useApplyObjectFilterDropdownFilterValue();

  const selectedOptionValues = isNonEmptyString(
    objectFilterDropdownCurrentRecordFilter?.value,
  )
    ? (z
        .array(z.string())
        .safeParse(parseJson(objectFilterDropdownCurrentRecordFilter.value))
        .data ?? [])
    : [];

  const { foundFieldMetadataItem: relationTargetFieldMetadataItem } =
    useAtomFamilySelectorValue(fieldMetadataItemByIdSelector, {
      fieldMetadataItemId:
        objectFilterDropdownCurrentRecordFilter?.relationTargetFieldMetadataId ??
        '',
    });

  const { selectOptions: sourceFieldSelectOptions } = useOptionsForSelect(
    filterValueFieldMetadataItem?.id ?? '',
  );

  const fieldSelectOptions =
    (isDefined(relationTargetFieldMetadataItem)
      ? relationTargetFieldMetadataItem.options
      : sourceFieldSelectOptions) ?? [];

  const selectOptions = filterSelectableFieldOptions({
    options: fieldSelectOptions,
    selectedValues: selectedOptionValues,
  });

  const normalizedSearchInput = normalizeSearchText(
    objectFilterDropdownSearchInput,
  );

  const optionsInDropdown = selectOptions.filter((option) =>
    normalizeSearchText(option.label).includes(normalizedSearchInput),
  );

  const handleSelectedOptionValuesChange = (optionValues: string[]) => {
    // Field order keeps the saved value stable however the options were ticked.
    const newSelectedOptions = selectOptions.filter((option) =>
      optionValues.includes(option.value),
    );

    const filterDisplayValue =
      newSelectedOptions.length > MAX_OPTIONS_TO_DISPLAY
        ? `${newSelectedOptions.length} options`
        : newSelectedOptions.map((option) => option.label).join(', ');

    applyObjectFilterDropdownFilterValue(
      isNonEmptyArray(newSelectedOptions)
        ? JSON.stringify(newSelectedOptions.map((option) => option.value))
        : EMPTY_FILTER_VALUE,
      filterDisplayValue,
    );
  };

  const fieldLabel = filterValueFieldMetadataItem?.label ?? '';

  return (
    <>
      <Dropdown.Search
        autoFocus
        value={objectFilterDropdownSearchInput}
        onValueChange={setObjectFilterDropdownSearchInput}
        placeholder={fieldLabel}
        aria-label={t`Search ${fieldLabel} options`}
      />
      <Dropdown.Separator />
      <SelectOptionDescriptionTooltipProvider>
        <Dropdown.Section scrollable>
          <Dropdown.SelectionGroup
            multiple
            aria-label={fieldLabel}
            value={selectedOptionValues}
            onValueChange={handleSelectedOptionValuesChange}
          >
            {optionsInDropdown.map((option) => (
              <SelectOptionDescriptionTooltip
                key={option.id}
                description={option.description}
              >
                <Dropdown.OptionItem value={option.value}>
                  {isDefined(option.color) ? (
                    <Tag color={option.color}>{option.label}</Tag>
                  ) : (
                    option.label
                  )}
                </Dropdown.OptionItem>
              </SelectOptionDescriptionTooltip>
            ))}
          </Dropdown.SelectionGroup>
          {!isNonEmptyArray(optionsInDropdown) && (
            <Dropdown.Empty>{t`No results`}</Dropdown.Empty>
          )}
        </Dropdown.Section>
      </SelectOptionDescriptionTooltipProvider>
    </>
  );
};
