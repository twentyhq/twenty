import { type DashboardFilterOverrides } from '@/page-layout/dashboard-filters/types/DashboardFilterOverrides';
import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const lastDashboardFilterOverridesFamilyState = createAtomFamilyState<
  DashboardFilterOverrides,
  string
>({
  key: 'lastDashboardFilterOverridesFamilyState',
  defaultValue: {},
  useSessionStorage: true,
});
