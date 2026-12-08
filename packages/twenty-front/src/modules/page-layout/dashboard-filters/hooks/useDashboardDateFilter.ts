import { useDashboardDateFilters } from '@/page-layout/dashboard-filters/hooks/useDashboardDateFilters';

export const useDashboardDateFilter = (filterId: string) =>
  useDashboardDateFilters().find(({ id }) => id === filterId);
