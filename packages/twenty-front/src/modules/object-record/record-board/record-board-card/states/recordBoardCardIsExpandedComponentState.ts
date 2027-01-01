import { RecordFieldListComponentInstanceContext } from '@/object-record/record-field-list/states/contexts/RecordFieldListComponentInstanceContext';
import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';

export const recordBoardCardIsExpandedComponentState =
  createAtomComponentState<boolean>({
    key: 'recordBoardCardIsExpandedComponentState',
    defaultValue: false,
    componentInstanceContext: RecordFieldListComponentInstanceContext,
  });
