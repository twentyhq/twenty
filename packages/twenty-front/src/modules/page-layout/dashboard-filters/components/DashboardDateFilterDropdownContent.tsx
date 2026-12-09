import { DATE_PICKER_DROPDOWN_CONTENT_WIDTH } from '@/object-record/object-filter-dropdown/constants/DatePickerDropdownContentWidth';
import { DashboardDateFilterOperandSelect } from '@/page-layout/dashboard-filters/components/DashboardDateFilterOperandSelect';
import { DashboardDateFilterValuePicker } from '@/page-layout/dashboard-filters/components/DashboardDateFilterValuePicker';
import { DropdownMenuHeader } from '@/ui/layout/dropdown/components/DropdownMenuHeader/DropdownMenuHeader';
import { DropdownMenuHeaderLeftComponent } from '@/ui/layout/dropdown/components/DropdownMenuHeader/internal/DropdownMenuHeaderLeftComponent';
import { DropdownMenuSeparator } from '@/ui/layout/dropdown/components/DropdownMenuSeparator';
import { LegacyDropdownContent } from '@/ui/layout/dropdown/components/LegacyDropdownContent';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { isRecordFilterOperandExpectingValue } from 'twenty-shared/utils';
import { IconX } from 'twenty-ui/icon';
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
  const { closeDropdown } = useCloseDropdown();

  const filterValue: PageLayoutFilterDefaultValue = dateFilter.defaultValue ?? {
    operand: ViewFilterOperand.IS,
    value: '',
  };

  return (
    <LegacyDropdownContent widthInPixels={DATE_PICKER_DROPDOWN_CONTENT_WIDTH}>
      <DropdownMenuHeader
        StartComponent={
          <DropdownMenuHeaderLeftComponent
            onClick={() => closeDropdown()}
            Icon={IconX}
          />
        }
      >
        {dateFilter.label}
      </DropdownMenuHeader>
      <DashboardDateFilterOperandSelect
        dateFilter={dateFilter}
        filterValue={filterValue}
      />
      {isRecordFilterOperandExpectingValue(filterValue.operand) && (
        <>
          <DropdownMenuSeparator />
          <DashboardDateFilterValuePicker
            dateFilter={dateFilter}
            filterValue={filterValue}
          />
        </>
      )}
    </LegacyDropdownContent>
  );
};
