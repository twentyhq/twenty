import { type DashboardFilterOverrides } from '@/page-layout/dashboard-filters/types/DashboardFilterOverrides';
import { getDashboardFilterOverridesWithValue } from '@/page-layout/dashboard-filters/utils/getDashboardFilterOverridesWithValue';
import { getDashboardFilterValue } from '@/page-layout/dashboard-filters/utils/getDashboardFilterValue';
import { isDefined } from 'twenty-shared/utils';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

export const getDashboardFilterOverridesToRestore = ({
  lastDashboardFilterOverrides,
  filters,
}: {
  lastDashboardFilterOverrides: DashboardFilterOverrides;
  filters: Pick<PageLayoutFilter, 'id' | 'type' | 'defaultValue'>[];
}): DashboardFilterOverrides =>
  filters.reduce<DashboardFilterOverrides>((overrides, filter) => {
    const value = lastDashboardFilterOverrides[filter.id];

    return isDefined(value)
      ? getDashboardFilterOverridesWithValue({
          overrides,
          filterId: filter.id,
          value,
          savedValue: getDashboardFilterValue(filter),
        })
      : overrides;
  }, {});
