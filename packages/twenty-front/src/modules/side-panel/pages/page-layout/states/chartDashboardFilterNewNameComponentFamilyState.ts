import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { createAtomComponentFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomComponentFamilyState';

export const chartDashboardFilterNewNameComponentFamilyState =
  createAtomComponentFamilyState<string, string>({
    key: 'chartDashboardFilterNewNameComponentFamilyState',
    defaultValue: '',
    componentInstanceContext: PageLayoutComponentInstanceContext,
  });
