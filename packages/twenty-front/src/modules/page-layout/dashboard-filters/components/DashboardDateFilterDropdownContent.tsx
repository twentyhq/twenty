import { DashboardFilterDropdownHeader } from '@/page-layout/dashboard-filters/components/DashboardFilterDropdownHeader';
import { DashboardDateFilterOperandSelect } from '@/page-layout/dashboard-filters/components/DashboardDateFilterOperandSelect';
import { DashboardDateFilterValuePicker } from '@/page-layout/dashboard-filters/components/DashboardDateFilterValuePicker';
import { isRecordFilterOperandExpectingValue } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import {
  type PageLayoutFilter,
  type PageLayoutFilterDefaultValue,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';

type DashboardDateFilterDropdownContentProps = {
  dateFilter: Pick<
    PageLayoutFilter,
    'id' | 'label' | 'bindings' | 'defaultValue'
  >;
};

export const DashboardDateFilterDropdownContent = ({
  dateFilter,
}: DashboardDateFilterDropdownContentProps) => {
  const filterValue: PageLayoutFilterDefaultValue = dateFilter.defaultValue ?? {
    operand: ViewFilterOperand.IS,
    value: '',
  };

  return (
    <>
      <DashboardFilterDropdownHeader label={dateFilter.label} />
      <DashboardDateFilterOperandSelect
        dateFilter={dateFilter}
        filterValue={filterValue}
      />
      {isRecordFilterOperandExpectingValue(filterValue.operand) && (
        <>
          <Dropdown.Separator />
          <DashboardDateFilterValuePicker
            dateFilter={dateFilter}
            filterValue={filterValue}
          />
        </>
      )}
    </>
  );
};
