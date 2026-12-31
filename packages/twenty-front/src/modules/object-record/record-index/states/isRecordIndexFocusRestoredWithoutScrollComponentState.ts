import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';
import { ViewComponentInstanceContext } from '@/views/states/contexts/ViewComponentInstanceContext';

export const isRecordIndexFocusRestoredWithoutScrollComponentState =
  createAtomComponentState<boolean>({
    key: 'isRecordIndexFocusRestoredWithoutScrollComponentState',
    defaultValue: false,
    componentInstanceContext: ViewComponentInstanceContext,
  });
