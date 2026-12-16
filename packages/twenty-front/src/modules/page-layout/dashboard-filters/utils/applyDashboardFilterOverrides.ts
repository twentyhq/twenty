import { type DashboardFilterOverrides } from '@/page-layout/dashboard-filters/types/DashboardFilterOverrides';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

export const applyDashboardFilterOverrides = ({
  filters,
  overrides,
}: {
  filters: PageLayoutFilter[];
  overrides: DashboardFilterOverrides;
}): PageLayoutFilter[] =>
  filters.map((filter) => ({
    ...filter,
    defaultValue: overrides[filter.id] ?? filter.defaultValue,
  }));
