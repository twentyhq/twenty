import { type DashboardFilterChipPlacement } from '@/page-layout/dashboard-filters/types/DashboardFilterChipPlacement';

export const getDashboardFilterValueInputId = (
  filterId: string,
  placement: DashboardFilterChipPlacement,
) => `dashboard-filter-value-input-${placement}-${filterId}`;
