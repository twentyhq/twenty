import { RecordCalendarComponentInstanceContext } from '@/object-record/record-calendar/states/contexts/RecordCalendarComponentInstanceContext';
import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';

export const recordCalendarDayToFetchMoreComponentState =
  createAtomComponentState<string | null>({
    key: 'recordCalendarDayToFetchMoreComponentState',
    defaultValue: null,
    componentInstanceContext: RecordCalendarComponentInstanceContext,
  });
