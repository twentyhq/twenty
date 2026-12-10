import { RECORD_CALENDAR_VISIBLE_RECORD_LIMIT } from '@/object-record/record-calendar/constants/RecordCalendarVisibleRecordLimit';

export const getRecordCalendarDayRemainingRecordCount = ({
  totalCount,
  loadedRecordCount,
  isExpanded,
}: {
  totalCount?: number;
  loadedRecordCount: number;
  isExpanded: boolean;
}) => {
  const dayRecordCount = Math.max(totalCount ?? 0, loadedRecordCount);

  const shownRecordCount = isExpanded
    ? loadedRecordCount
    : Math.min(loadedRecordCount, RECORD_CALENDAR_VISIBLE_RECORD_LIMIT);

  return dayRecordCount - shownRecordCount;
};
