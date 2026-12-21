import { DashboardFilterChipDropdown } from '@/page-layout/dashboard-filters/components/DashboardFilterChipDropdown';
import { DashboardFilterChipValueInput } from '@/page-layout/dashboard-filters/components/DashboardFilterChipValueInput';
import { getDashboardFilterValue } from '@/page-layout/dashboard-filters/utils/getDashboardFilterValue';
import {
  type PageLayoutFilter,
  PageLayoutFilterType,
} from '~/generated-metadata/graphql';

type DashboardInlineValueFilterChipProps = {
  filter: Pick<
    PageLayoutFilter,
    'id' | 'type' | 'label' | 'icon' | 'defaultValue'
  >;
};

export const DashboardInlineValueFilterChip = ({
  filter,
}: DashboardInlineValueFilterChipProps) => {
  const filterValue = getDashboardFilterValue(filter);

  return (
    <DashboardFilterChipDropdown
      filter={filter}
      filterValue={filterValue}
      valueInput={
        <DashboardFilterChipValueInput
          type={filter.type === PageLayoutFilterType.NUMBER ? 'number' : 'text'}
          filter={filter}
          filterValue={filterValue}
        />
      }
    />
  );
};
