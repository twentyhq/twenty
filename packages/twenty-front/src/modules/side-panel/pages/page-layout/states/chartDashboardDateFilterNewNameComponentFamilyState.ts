import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { createAtomComponentFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomComponentFamilyState';

export const chartDashboardDateFilterNewNameComponentFamilyState =
  createAtomComponentFamilyState<string, string>({
    key: 'chartDashboardDateFilterNewNameComponentFamilyState',
    defaultValue: '',
    componentInstanceContext: PageLayoutComponentInstanceContext,
  });
