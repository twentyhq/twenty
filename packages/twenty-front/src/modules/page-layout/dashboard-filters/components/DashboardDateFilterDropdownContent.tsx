import { DashboardDateFilterOperandSelect } from '@/page-layout/dashboard-filters/components/DashboardDateFilterOperandSelect';
import { DashboardDateFilterValuePicker } from '@/page-layout/dashboard-filters/components/DashboardDateFilterValuePicker';
import { useLingui } from '@lingui/react/macro';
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
  const { t } = useLingui();

  const filterValue: PageLayoutFilterDefaultValue = dateFilter.defaultValue ?? {
    operand: ViewFilterOperand.IS,
    value: '',
  };

  return (
    <>
      <Dropdown.Header>
        <Dropdown.Title>{dateFilter.label}</Dropdown.Title>
        <Dropdown.Close aria-label={t`Close`} />
      </Dropdown.Header>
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
