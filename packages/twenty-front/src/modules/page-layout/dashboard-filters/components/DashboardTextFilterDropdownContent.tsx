import { getOperandLabel } from '@/object-record/object-filter-dropdown/utils/getOperandLabel';
import { DashboardFilterDropdownHeader } from '@/page-layout/dashboard-filters/components/DashboardFilterDropdownHeader';
import { DashboardFilterDropdownValueInput } from '@/page-layout/dashboard-filters/components/DashboardFilterDropdownValueInput';
import { DASHBOARD_TEXT_FILTER_OPERANDS } from '@/page-layout/dashboard-filters/constants/DashboardTextFilterOperands';
import { useSetDashboardFilterValue } from '@/page-layout/dashboard-filters/hooks/useSetDashboardFilterValue';
import { DropdownMenuInnerSelect } from '@/ui/layout/dropdown/components/DropdownMenuInnerSelect';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { useLingui } from '@lingui/react/macro';
import {
  isDefined,
  isRecordFilterOperandExpectingValue,
} from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { type SelectOption } from 'twenty-ui/primitives/input';
import {
  type PageLayoutFilter,
  type PageLayoutFilterDefaultValue,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';

type DashboardTextFilterDropdownContentProps = {
  textFilter: Pick<PageLayoutFilter, 'id' | 'label' | 'defaultValue'>;
};

export const DashboardTextFilterDropdownContent = ({
  textFilter,
}: DashboardTextFilterDropdownContentProps) => {
  const { t } = useLingui();
  const { setDashboardFilterValue } = useSetDashboardFilterValue();
  const { closeDropdown } = useCloseDropdown();
  const filterValue: PageLayoutFilterDefaultValue = textFilter.defaultValue ?? {
    operand: ViewFilterOperand.CONTAINS,
    value: '',
  };

  const operandOptions: SelectOption[] = DASHBOARD_TEXT_FILTER_OPERANDS.map(
    (operand) => ({ label: getOperandLabel(operand), value: operand }),
  );

  const handleOperandChange = ({ value }: SelectOption) => {
    const operand = DASHBOARD_TEXT_FILTER_OPERANDS.find(
      (textOperand) => textOperand === value,
    );

    if (!isDefined(operand)) {
      return;
    }

    setDashboardFilterValue({
      filterId: textFilter.id,
      value: {
        operand,
        value: isRecordFilterOperandExpectingValue(operand)
          ? filterValue.value
          : '',
      },
    });
  };

  const handleValueChange = (value: string) => {
    setDashboardFilterValue({
      filterId: textFilter.id,
      value: { operand: filterValue.operand, value },
    });
  };

  return (
    <>
      <DashboardFilterDropdownHeader label={textFilter.label} />
      <DropdownMenuInnerSelect
        dropdownId={`dashboard-filter-${textFilter.id}-operand`}
        aria-label={t`Operand`}
        selectedOption={
          operandOptions.find(({ value }) => value === filterValue.operand) ??
          operandOptions[0]
        }
        onChange={handleOperandChange}
        options={operandOptions}
        widthInPixels={GenericDropdownContentWidth.ExtraLarge}
      />
      {isRecordFilterOperandExpectingValue(filterValue.operand) && (
        <>
          <Dropdown.Separator />
          <DashboardFilterDropdownValueInput
            type="text"
            label={textFilter.label}
            value={filterValue.value}
            onValueChange={handleValueChange}
            onEnter={() => closeDropdown(`dashboard-filter-${textFilter.id}`)}
          />
        </>
      )}
    </>
  );
};
