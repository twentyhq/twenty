import { type DashboardDateFilterValue } from '@/page-layout/dashboard-filters/types/DashboardDateFilterValue';

export type DashboardFilterOverrides = Partial<
  Record<string, DashboardDateFilterValue | null>
>;
