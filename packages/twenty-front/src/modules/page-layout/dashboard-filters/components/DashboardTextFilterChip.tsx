import { getOperandLabelShort } from '@/object-record/object-filter-dropdown/utils/getOperandLabel';
import { DashboardFilterChipDropdown } from '@/page-layout/dashboard-filters/components/DashboardFilterChipDropdown';
import { DashboardTextFilterDropdownContent } from '@/page-layout/dashboard-filters/components/DashboardTextFilterDropdownContent';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { isDefined, isRecordFilterValueValid } from 'twenty-shared/utils';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

type DashboardTextFilterChipProps = {
  textFilter: Pick<
    PageLayoutFilter,
    'id' | 'type' | 'label' | 'icon' | 'defaultValue'
  >;
};

export const DashboardTextFilterChip = ({
  textFilter,
}: DashboardTextFilterChipProps) => {
  const { defaultValue } = textFilter;

  return (
    <DashboardFilterChipDropdown
      filter={textFilter}
      labelValue={
        isDefined(defaultValue) && isRecordFilterValueValid(defaultValue)
          ? `${getOperandLabelShort(defaultValue.operand)} ${defaultValue.value}`.trimEnd()
          : ''
      }
      dropdownType="picker"
      contentWidth={GenericDropdownContentWidth.ExtraLarge}
    >
      <DashboardTextFilterDropdownContent textFilter={textFilter} />
    </DashboardFilterChipDropdown>
  );
};
