import { DashboardFilterOperandSelect } from '@/page-layout/dashboard-filters/components/DashboardFilterOperandSelect';
import { DashboardFilterDropdownHeader } from '@/page-layout/dashboard-filters/components/DashboardFilterDropdownHeader';
import { DashboardFilterDropdownValueInput } from '@/page-layout/dashboard-filters/components/DashboardFilterDropdownValueInput';
import { DASHBOARD_TEXT_FILTER_OPERANDS } from '@/page-layout/dashboard-filters/constants/DashboardTextFilterOperands';
import { useSetDashboardFilterValue } from '@/page-layout/dashboard-filters/hooks/useSetDashboardFilterValue';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { isRecordFilterOperandExpectingValue } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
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
  const { setDashboardFilterValue } = useSetDashboardFilterValue();
  const { closeDropdown } = useCloseDropdown();
  const filterValue: PageLayoutFilterDefaultValue = textFilter.defaultValue ?? {
    operand: ViewFilterOperand.CONTAINS,
    value: '',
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
      <DashboardFilterOperandSelect
        filterId={textFilter.id}
        operands={DASHBOARD_TEXT_FILTER_OPERANDS}
        filterValue={filterValue}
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
