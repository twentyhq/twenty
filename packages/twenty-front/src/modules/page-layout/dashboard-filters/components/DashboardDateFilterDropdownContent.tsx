import { DATE_PICKER_DROPDOWN_CONTENT_WIDTH } from '@/object-record/object-filter-dropdown/constants/DatePickerDropdownContentWidth';
import { DashboardDateFilterOperandSelect } from '@/page-layout/dashboard-filters/components/DashboardDateFilterOperandSelect';
import { DashboardDateFilterValuePicker } from '@/page-layout/dashboard-filters/components/DashboardDateFilterValuePicker';
import { useDashboardDateFilter } from '@/page-layout/dashboard-filters/hooks/useDashboardDateFilter';
import { useDashboardDateFilterSelectedOperand } from '@/page-layout/dashboard-filters/hooks/useDashboardDateFilterSelectedOperand';
import { DropdownMenuHeader } from '@/ui/layout/dropdown/components/DropdownMenuHeader/DropdownMenuHeader';
import { DropdownMenuHeaderLeftComponent } from '@/ui/layout/dropdown/components/DropdownMenuHeader/internal/DropdownMenuHeaderLeftComponent';
import { DropdownMenuSeparator } from '@/ui/layout/dropdown/components/DropdownMenuSeparator';
import { LegacyDropdownContent } from '@/ui/layout/dropdown/components/LegacyDropdownContent';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import {
  isDefined,
  isRecordFilterOperandExpectingValue,
} from 'twenty-shared/utils';
import { IconX } from 'twenty-ui/icon';

type DashboardDateFilterDropdownContentProps = {
  filterId: string;
  dropdownId: string;
};

export const DashboardDateFilterDropdownContent = ({
  filterId,
  dropdownId,
}: DashboardDateFilterDropdownContentProps) => {
  const dateFilter = useDashboardDateFilter(filterId);
  const selectedOperand = useDashboardDateFilterSelectedOperand(filterId);
  const { closeDropdown } = useCloseDropdown();

  if (!isDefined(dateFilter)) {
    return null;
  }

  return (
    <LegacyDropdownContent widthInPixels={DATE_PICKER_DROPDOWN_CONTENT_WIDTH}>
      <DropdownMenuHeader
        StartComponent={
          <DropdownMenuHeaderLeftComponent
            onClick={() => closeDropdown(dropdownId)}
            Icon={IconX}
          />
        }
      >
        {dateFilter.label}
      </DropdownMenuHeader>
      <DashboardDateFilterOperandSelect
        filterId={filterId}
        dropdownId={`${dropdownId}-inner-select-operand`}
      />
      {isRecordFilterOperandExpectingValue(selectedOperand) && (
        <>
          <DropdownMenuSeparator />
          <DashboardDateFilterValuePicker
            filterId={filterId}
            dropdownId={dropdownId}
          />
        </>
      )}
    </LegacyDropdownContent>
  );
};
