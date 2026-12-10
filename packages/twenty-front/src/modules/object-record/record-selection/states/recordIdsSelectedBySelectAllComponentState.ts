import { RecordSelectionComponentInstanceContext } from '@/object-record/record-selection/states/contexts/RecordSelectionComponentInstanceContext';
import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';

export const recordIdsSelectedBySelectAllComponentState =
  createAtomComponentState<string[]>({
    key: 'recordIdsSelectedBySelectAllComponentState',
    defaultValue: [],
    componentInstanceContext: RecordSelectionComponentInstanceContext,
  });
