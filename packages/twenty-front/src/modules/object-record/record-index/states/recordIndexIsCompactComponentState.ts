import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';
import { ViewComponentInstanceContext } from '@/views/states/contexts/ViewComponentInstanceContext';

export const recordIndexIsCompactComponentState =
  createAtomComponentState<boolean>({
    key: 'recordIndexIsCompactComponentState',
    defaultValue: false,
    componentInstanceContext: ViewComponentInstanceContext,
  });
