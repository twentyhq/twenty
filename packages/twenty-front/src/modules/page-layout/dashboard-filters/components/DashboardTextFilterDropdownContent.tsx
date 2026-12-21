import { DashboardFilterOperandSelect } from '@/page-layout/dashboard-filters/components/DashboardFilterOperandSelect';
import { DashboardFilterDropdownHeader } from '@/page-layout/dashboard-filters/components/DashboardFilterDropdownHeader';
import { DashboardFilterDropdownValueInput } from '@/page-layout/dashboard-filters/components/DashboardFilterDropdownValueInput';
import { DASHBOARD_TEXT_FILTER_OPERANDS } from '@/page-layout/dashboard-filters/constants/DashboardTextFilterOperands';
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
  const filterValue: PageLayoutFilterDefaultValue = textFilter.defaultValue ?? {
    operand: ViewFilterOperand.CONTAINS,
    value: '',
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
            filter={textFilter}
            filterValue={filterValue}
          />
        </>
      )}
    </>
  );
};
