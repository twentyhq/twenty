import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { createAtomComponentFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomComponentFamilyState';

export const dashboardFilterNewNameComponentFamilyState =
  createAtomComponentFamilyState<string, string>({
    key: 'dashboardFilterNewNameComponentFamilyState',
    defaultValue: '',
    componentInstanceContext: PageLayoutComponentInstanceContext,
  });
