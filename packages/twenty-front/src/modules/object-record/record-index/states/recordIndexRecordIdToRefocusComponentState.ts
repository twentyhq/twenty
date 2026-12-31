import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';
import { ViewComponentInstanceContext } from '@/views/states/contexts/ViewComponentInstanceContext';

export const recordIndexRecordIdToRefocusComponentState =
  createAtomComponentState<string | null>({
    key: 'recordIndexRecordIdToRefocusComponentState',
    defaultValue: null,
    componentInstanceContext: ViewComponentInstanceContext,
  });
