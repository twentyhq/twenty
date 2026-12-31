import { type RecordIndexFocusToRestore } from '@/object-record/record-index/types/RecordIndexFocusToRestore';
import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';
import { ViewComponentInstanceContext } from '@/views/states/contexts/ViewComponentInstanceContext';

export const recordIndexFocusToRestoreComponentState =
  createAtomComponentState<RecordIndexFocusToRestore | null>({
    key: 'recordIndexFocusToRestoreComponentState',
    defaultValue: null,
    componentInstanceContext: ViewComponentInstanceContext,
  });
