import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { createAtomComponentFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomComponentFamilyState';
import { type ViewFilterOperand } from '~/generated-metadata/graphql';

export const dashboardDateFilterPendingOperandComponentFamilyState =
  createAtomComponentFamilyState<ViewFilterOperand | undefined, string>({
    key: 'dashboardDateFilterPendingOperandComponentFamilyState',
    defaultValue: undefined,
    componentInstanceContext: PageLayoutComponentInstanceContext,
  });
