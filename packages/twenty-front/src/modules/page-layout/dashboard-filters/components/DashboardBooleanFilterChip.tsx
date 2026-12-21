import { getOperandLabelShort } from '@/object-record/object-filter-dropdown/utils/getOperandLabel';
import { DashboardBooleanFilterDropdownContent } from '@/page-layout/dashboard-filters/components/DashboardBooleanFilterDropdownContent';
import { DashboardFilterChipDropdown } from '@/page-layout/dashboard-filters/components/DashboardFilterChipDropdown';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

type DashboardBooleanFilterChipProps = {
  booleanFilter: Pick<
    PageLayoutFilter,
    'id' | 'type' | 'label' | 'icon' | 'defaultValue'
  >;
};

export const DashboardBooleanFilterChip = ({
  booleanFilter,
}: DashboardBooleanFilterChipProps) => {
  const { t } = useLingui();
  const { defaultValue } = booleanFilter;
  const valueLabels: Partial<Record<string, string>> = {
    true: t`True`,
    false: t`False`,
  };
  const valueLabel = valueLabels[defaultValue?.value ?? ''];

  return (
    <DashboardFilterChipDropdown
      filter={booleanFilter}
      labelValue={
        isDefined(defaultValue) && isDefined(valueLabel)
          ? `${getOperandLabelShort(defaultValue.operand)}${valueLabel}`
          : ''
      }
      dropdownType="picker"
      contentWidth={GenericDropdownContentWidth.ExtraLarge}
    >
      <DashboardBooleanFilterDropdownContent booleanFilter={booleanFilter} />
    </DashboardFilterChipDropdown>
  );
};
