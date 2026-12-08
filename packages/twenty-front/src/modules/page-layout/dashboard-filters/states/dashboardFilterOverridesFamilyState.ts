import { type DashboardFilterOverrides } from '@/page-layout/dashboard-filters/types/DashboardFilterOverrides';
import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const dashboardFilterOverridesFamilyState = createAtomFamilyState<
  DashboardFilterOverrides,
  string
>({
  key: 'dashboardFilterOverridesFamilyState',
  defaultValue: {},
  useLocalStorage: true,
  localStorageOptions: { getOnInit: true },
});
