import { DashboardFilterChipDropdown } from '@/page-layout/dashboard-filters/components/DashboardFilterChipDropdown';
import { DashboardFilterChipValueInput } from '@/page-layout/dashboard-filters/components/DashboardFilterChipValueInput';
import { DashboardFilterDefaultValueInlineInput } from '@/page-layout/dashboard-filters/components/DashboardFilterDefaultValueInlineInput';
import { useSetDashboardFilterValue } from '@/page-layout/dashboard-filters/hooks/useSetDashboardFilterValue';
import { type DashboardFilterChipPlacement } from '@/page-layout/dashboard-filters/types/DashboardFilterChipPlacement';
import { getDashboardFilterValue } from '@/page-layout/dashboard-filters/utils/getDashboardFilterValue';
import { getDashboardFilterValueInputId } from '@/page-layout/dashboard-filters/utils/getDashboardFilterValueInputId';
import {
  type PageLayoutFilter,
  PageLayoutFilterType,
} from '~/generated-metadata/graphql';

type DashboardInlineValueFilterChipProps = {
  placement: DashboardFilterChipPlacement;
  filter: Pick<
    PageLayoutFilter,
    'id' | 'type' | 'label' | 'icon' | 'defaultValue'
  >;
};

export const DashboardInlineValueFilterChip = ({
  placement,
  filter,
}: DashboardInlineValueFilterChipProps) => {
  const { setDashboardFilterValue } = useSetDashboardFilterValue();
  const filterValue = getDashboardFilterValue(filter);

  const handleValueChange = (value: string) =>
    setDashboardFilterValue({
      filterId: filter.id,
      value: { operand: filterValue.operand, value },
    });

  const ValueInput =
    placement === 'settings'
      ? DashboardFilterDefaultValueInlineInput
      : DashboardFilterChipValueInput;

  return (
    <DashboardFilterChipDropdown
      placement={placement}
      filter={filter}
      filterValue={filterValue}
      valueInput={
        <ValueInput
          id={getDashboardFilterValueInputId(filter.id, placement)}
          type={filter.type === PageLayoutFilterType.NUMBER ? 'number' : 'text'}
          label={filter.label}
          value={filterValue.value}
          onValueChange={handleValueChange}
        />
      }
    />
  );
};
