import { DashboardFilterDropdownHeader } from '@/page-layout/dashboard-filters/components/DashboardFilterDropdownHeader';
import { fieldMetadataItemByIdSelector } from '@/object-metadata/states/fieldMetadataItemByIdSelector';
import { getOperandLabel } from '@/object-record/object-filter-dropdown/utils/getOperandLabel';
import { filterSelectableFieldOptions } from '@/object-record/record-field/ui/utils/filterSelectableFieldOptions';
import { DASHBOARD_SELECT_FILTER_OPERANDS } from '@/page-layout/dashboard-filters/constants/DashboardSelectFilterOperands';
import { useSetDashboardFilterValue } from '@/page-layout/dashboard-filters/hooks/useSetDashboardFilterValue';
import { DropdownMenuInnerSelect } from '@/ui/layout/dropdown/components/DropdownMenuInnerSelect';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import {
  arrayOfStringsOrVariablesSchema,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconCircleOff } from 'twenty-ui/icon';
import { Tag } from 'twenty-ui/primitives/data-display';
import { normalizeSearchText } from 'twenty-ui/utilities';
import { type SelectOption } from 'twenty-ui/primitives/input';
import {
  type PageLayoutFilter,
  type PageLayoutFilterDefaultValue,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';

const NO_VALUE_OPTION_VALUE = '';

type DashboardSelectFilterDropdownContentProps = {
  selectFilter: Pick<
    PageLayoutFilter,
    'id' | 'label' | 'fieldMetadataId' | 'defaultValue'
  >;
};

export const DashboardSelectFilterDropdownContent = ({
  selectFilter,
}: DashboardSelectFilterDropdownContentProps) => {
  const { t } = useLingui();
  const { setDashboardFilterValue } = useSetDashboardFilterValue();
  const { foundFieldMetadataItem: sourceFieldMetadataItem } =
    useAtomFamilySelectorValue(fieldMetadataItemByIdSelector, {
      fieldMetadataItemId: selectFilter.fieldMetadataId ?? '',
    });

  const filterValue: PageLayoutFilterDefaultValue =
    selectFilter.defaultValue ?? { operand: ViewFilterOperand.IS, value: '' };
  const selectedOptionValues =
    arrayOfStringsOrVariablesSchema.safeParse(filterValue.value).data ?? [];
  const [searchFilter, setSearchFilter] = useState('');
  const normalizedSearchFilter = normalizeSearchText(searchFilter);
  const options = filterSelectableFieldOptions({
    options: sourceFieldMetadataItem?.options ?? [],
    selectedValues: selectedOptionValues,
  }).filter(({ label }) =>
    normalizeSearchText(label).includes(normalizedSearchFilter),
  );
  const isNoValueOptionVisible = normalizeSearchText(t`No value`).includes(
    normalizedSearchFilter,
  );

  const operandOptions: SelectOption[] = DASHBOARD_SELECT_FILTER_OPERANDS.map(
    (operand) => ({ label: getOperandLabel(operand), value: operand }),
  );

  const handleOperandChange = ({ value }: SelectOption) => {
    const operand = DASHBOARD_SELECT_FILTER_OPERANDS.find(
      (selectOperand) => selectOperand === value,
    );

    if (!isDefined(operand)) {
      return;
    }

    setDashboardFilterValue({
      filterId: selectFilter.id,
      value: { operand, value: filterValue.value },
    });
  };

  const handleSelectedOptionValuesChange = (optionValues: string[]) => {
    // Field order keeps re-ticked values equal to the saved ones; options deleted from the field drop out.
    const orderedOptionValues = [
      NO_VALUE_OPTION_VALUE,
      ...(sourceFieldMetadataItem?.options ?? []).map(({ value }) => value),
    ].filter((value) => optionValues.includes(value));

    setDashboardFilterValue({
      filterId: selectFilter.id,
      value: {
        operand: filterValue.operand,
        value: isNonEmptyArray(orderedOptionValues)
          ? JSON.stringify(orderedOptionValues)
          : '',
      },
    });
  };

  return (
    <>
      <DashboardFilterDropdownHeader label={selectFilter.label} />
      <DropdownMenuInnerSelect
        dropdownId={`dashboard-filter-${selectFilter.id}-operand`}
        aria-label={t`Operand`}
        selectedOption={
          operandOptions.find(({ value }) => value === filterValue.operand) ??
          operandOptions[0]
        }
        onChange={handleOperandChange}
        options={operandOptions}
        widthInPixels={GenericDropdownContentWidth.ExtraLarge}
      />
      <Dropdown.Separator />
      <Dropdown.Search
        autoFocus
        value={searchFilter}
        onValueChange={setSearchFilter}
        placeholder={t`Search`}
        aria-label={t`Search ${selectFilter.label} options`}
      />
      <Dropdown.Separator />
      <Dropdown.Section scrollable>
        <Dropdown.SelectionGroup
          multiple
          aria-label={selectFilter.label}
          value={selectedOptionValues}
          onValueChange={handleSelectedOptionValuesChange}
        >
          {isNoValueOptionVisible && (
            <Dropdown.OptionItem
              value={NO_VALUE_OPTION_VALUE}
              startIcon={<IconCircleOff />}
            >
              {t`No value`}
            </Dropdown.OptionItem>
          )}
          {options.map((option) => (
            <Dropdown.OptionItem key={option.id} value={option.value}>
              {isDefined(option.color) ? (
                <Tag color={option.color}>{option.label}</Tag>
              ) : (
                option.label
              )}
            </Dropdown.OptionItem>
          ))}
        </Dropdown.SelectionGroup>
      </Dropdown.Section>
    </>
  );
};
