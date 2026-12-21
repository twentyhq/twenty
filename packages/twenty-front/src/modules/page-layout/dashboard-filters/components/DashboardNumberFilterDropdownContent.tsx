import { DashboardFilterOperandSelect } from '@/page-layout/dashboard-filters/components/DashboardFilterOperandSelect';
import { DashboardFilterDropdownHeader } from '@/page-layout/dashboard-filters/components/DashboardFilterDropdownHeader';
import { DashboardFilterDropdownValueInput } from '@/page-layout/dashboard-filters/components/DashboardFilterDropdownValueInput';
import { DASHBOARD_NUMBER_FILTER_OPERANDS } from '@/page-layout/dashboard-filters/constants/DashboardNumberFilterOperands';
import { Dropdown } from 'twenty-ui/components/navigation';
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
  const filterValue: PageLayoutFilterDefaultValue =
    numberFilter.defaultValue ?? {
      operand: ViewFilterOperand.GREATER_THAN_OR_EQUAL,
      value: '',
    };

  return (
    <>
      <DashboardFilterDropdownHeader label={numberFilter.label} />
      <DashboardFilterOperandSelect
        filterId={numberFilter.id}
        operands={DASHBOARD_NUMBER_FILTER_OPERANDS}
        filterValue={filterValue}
      />
      <Dropdown.Separator />
      <DashboardFilterDropdownValueInput
        type="number"
        filter={numberFilter}
        filterValue={filterValue}
      />
    </>
  );
};
