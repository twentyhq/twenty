import { type DashboardFilterChipPlacement } from '@/page-layout/dashboard-filters/contexts/DashboardFilterChipPlacementContext';

export const getDashboardFilterValueInputId = (
  filterId: string,
  placement: DashboardFilterChipPlacement,
) => `dashboard-filter-value-input-${placement}-${filterId}`;
