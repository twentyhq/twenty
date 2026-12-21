import { getOperandLabelShort } from '@/object-record/object-filter-dropdown/utils/getOperandLabel';
import { DashboardFilterChipDropdown } from '@/page-layout/dashboard-filters/components/DashboardFilterChipDropdown';
import { DashboardNumberFilterDropdownContent } from '@/page-layout/dashboard-filters/components/DashboardNumberFilterDropdownContent';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { isDefined, isRecordFilterValueValid } from 'twenty-shared/utils';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

type DashboardNumberFilterChipProps = {
  numberFilter: Pick<
    PageLayoutFilter,
    'id' | 'type' | 'label' | 'icon' | 'defaultValue'
  >;
};

export const DashboardNumberFilterChip = ({
  numberFilter,
}: DashboardNumberFilterChipProps) => {
  const { defaultValue } = numberFilter;

  return (
    <DashboardFilterChipDropdown
      filter={numberFilter}
      labelValue={
        isDefined(defaultValue) && isRecordFilterValueValid(defaultValue)
          ? `${getOperandLabelShort(defaultValue.operand)} ${defaultValue.value}`
          : ''
      }
      dropdownType="picker"
      contentWidth={GenericDropdownContentWidth.ExtraLarge}
    >
      <DashboardNumberFilterDropdownContent numberFilter={numberFilter} />
    </DashboardFilterChipDropdown>
  );
};
