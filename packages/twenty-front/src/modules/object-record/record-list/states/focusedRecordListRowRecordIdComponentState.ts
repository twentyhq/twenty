import { RecordListComponentInstanceContext } from '@/object-record/record-list/states/contexts/RecordListComponentInstanceContext';
import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';

export const focusedRecordListRowRecordIdComponentState =
  createAtomComponentState<string | null>({
    key: 'focusedRecordListRowRecordIdComponentState',
    defaultValue: null,
    componentInstanceContext: RecordListComponentInstanceContext,
  });
