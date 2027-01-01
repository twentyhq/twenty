import { RecordListComponentInstanceContext } from '@/object-record/record-list/states/contexts/RecordListComponentInstanceContext';
import { focusedRecordListRowRecordIdComponentState } from '@/object-record/record-list/states/focusedRecordListRowRecordIdComponentState';
import { createAtomComponentFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomComponentFamilySelector';

export const isRecordListRowFocusedComponentFamilySelector =
  createAtomComponentFamilySelector<boolean, string>({
    key: 'isRecordListRowFocusedComponentFamilySelector',
    componentInstanceContext: RecordListComponentInstanceContext,
    get:
      ({ instanceId, familyKey: recordId }) =>
      ({ get }) =>
        get(focusedRecordListRowRecordIdComponentState, { instanceId }) ===
        recordId,
  });
