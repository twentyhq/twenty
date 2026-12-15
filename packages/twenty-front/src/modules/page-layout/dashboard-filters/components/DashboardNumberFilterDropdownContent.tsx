import { getOperandLabel } from '@/object-record/object-filter-dropdown/utils/getOperandLabel';
import { DASHBOARD_NUMBER_FILTER_OPERANDS } from '@/page-layout/dashboard-filters/constants/DashboardNumberFilterOperands';
import { useSetDashboardFilterValue } from '@/page-layout/dashboard-filters/hooks/useSetDashboardFilterValue';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { DropdownMenuInnerSelect } from '@/ui/layout/dropdown/components/DropdownMenuInnerSelect';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { Input, type SelectOption } from 'twenty-ui/primitives/input';
import {
  type PageLayoutFilter,
  type PageLayoutFilterDefaultValue,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';

type DashboardNumberFilterDropdownContentProps = {
  numberFilter: Pick<PageLayoutFilter, 'id' | 'label' | 'defaultValue'>;
};

export const DashboardNumberFilterDropdownContent = ({
  numberFilter,
}: DashboardNumberFilterDropdownContentProps) => {
  const { t } = useLingui();
  const { setDashboardFilterValue } = useSetDashboardFilterValue();
  const { closeDropdown } = useCloseDropdown();
  const filterValue: PageLayoutFilterDefaultValue =
    numberFilter.defaultValue ?? {
      operand: ViewFilterOperand.GREATER_THAN_OR_EQUAL,
      value: '',
    };

  const operandOptions: SelectOption[] = DASHBOARD_NUMBER_FILTER_OPERANDS.map(
    (operand) => ({ label: getOperandLabel(operand), value: operand }),
  );

  const handleOperandChange = ({ value }: SelectOption) => {
    const operand = DASHBOARD_NUMBER_FILTER_OPERANDS.find(
      (numberOperand) => numberOperand === value,
    );

    if (!isDefined(operand)) {
      return;
    }

    setDashboardFilterValue({
      filterId: numberFilter.id,
      value: { operand, value: filterValue.value },
    });
  };

  const handleValueChange = (value: string) => {
    setDashboardFilterValue({
      filterId: numberFilter.id,
      value: { operand: filterValue.operand, value },
    });
  };

  return (
    <>
      <Dropdown.Header>
        <Dropdown.Title>{numberFilter.label}</Dropdown.Title>
        <Dropdown.Close aria-label={t`Close`} />
      </Dropdown.Header>
      <DropdownMenuInnerSelect
        dropdownId={`dashboard-filter-${numberFilter.id}-operand`}
        aria-label={t`Operand`}
        selectedOption={
          operandOptions.find(({ value }) => value === filterValue.operand) ??
          operandOptions[0]
        }
        onChange={handleOperandChange}
        options={operandOptions}
        widthInPixels={GenericDropdownContentWidth.Large}
      />
      <Dropdown.Separator />
      <Dropdown.Section>
        <Input
          type="number"
          size="sm"
          aria-label={numberFilter.label}
          placeholder={numberFilter.label}
          value={filterValue.value}
          onValueChange={handleValueChange}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              closeDropdown(`dashboard-filter-${numberFilter.id}`);
            }
          }}
          autoFocus
        />
      </Dropdown.Section>
    </>
  );
};
