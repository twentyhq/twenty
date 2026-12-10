import { RecordCalendarComponentInstanceContext } from '@/object-record/record-calendar/states/contexts/RecordCalendarComponentInstanceContext';
import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';

export const recordCalendarRecordCountByDayComponentState =
  createAtomComponentState<Record<string, number>>({
    key: 'recordCalendarRecordCountByDayComponentState',
    defaultValue: {},
    componentInstanceContext: RecordCalendarComponentInstanceContext,
  });
