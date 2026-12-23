import { DashboardBooleanFilterDropdownContent } from '@/page-layout/dashboard-filters/components/DashboardBooleanFilterDropdownContent';
import { DashboardFilterChipDropdown } from '@/page-layout/dashboard-filters/components/DashboardFilterChipDropdown';
import { type DashboardFilterChipPlacement } from '@/page-layout/dashboard-filters/types/DashboardFilterChipPlacement';
import { getDashboardFilterValue } from '@/page-layout/dashboard-filters/utils/getDashboardFilterValue';
import { useLingui } from '@lingui/react/macro';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

type DashboardBooleanFilterChipProps = {
  placement: DashboardFilterChipPlacement;
  booleanFilter: Pick<
    PageLayoutFilter,
    'id' | 'type' | 'label' | 'icon' | 'defaultValue'
  >;
};

export const DashboardBooleanFilterChip = ({
  placement,
  booleanFilter,
}: DashboardBooleanFilterChipProps) => {
  const { t } = useLingui();
  const filterValue = getDashboardFilterValue(booleanFilter);
  const valueLabels: Partial<Record<string, string>> = {
    true: t`True`,
    false: t`False`,
  };

  return (
    <DashboardFilterChipDropdown
      placement={placement}
      filter={booleanFilter}
      filterValue={filterValue}
      valueLabel={valueLabels[filterValue.value]}
    >
      <DashboardBooleanFilterDropdownContent booleanFilter={booleanFilter} />
    </DashboardFilterChipDropdown>
  );
};
