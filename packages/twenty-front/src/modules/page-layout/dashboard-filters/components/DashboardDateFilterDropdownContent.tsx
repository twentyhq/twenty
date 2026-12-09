import { DATE_PICKER_DROPDOWN_CONTENT_WIDTH } from '@/object-record/object-filter-dropdown/constants/DatePickerDropdownContentWidth';
import { DashboardDateFilterOperandSelect } from '@/page-layout/dashboard-filters/components/DashboardDateFilterOperandSelect';
import { DropdownMenuHeader } from '@/ui/layout/dropdown/components/DropdownMenuHeader/DropdownMenuHeader';
import { DropdownMenuHeaderLeftComponent } from '@/ui/layout/dropdown/components/DropdownMenuHeader/internal/DropdownMenuHeaderLeftComponent';
import { LegacyDropdownContent } from '@/ui/layout/dropdown/components/LegacyDropdownContent';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { IconX } from 'twenty-ui/icon';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

type DashboardDateFilterDropdownContentProps = {
  dateFilter: Pick<PageLayoutFilter, 'id' | 'label' | 'defaultValue'>;
};

export const DashboardDateFilterDropdownContent = ({
  dateFilter,
}: DashboardDateFilterDropdownContentProps) => {
  const { closeDropdown } = useCloseDropdown();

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
      <DashboardDateFilterOperandSelect dateFilter={dateFilter} />
    </LegacyDropdownContent>
  );
};
