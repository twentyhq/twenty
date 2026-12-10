import { type RecordCalendarGroupByResult } from '@/object-record/record-calendar/types/RecordCalendarGroupByResult';
import { isDefined } from 'twenty-shared/utils';

export const getRecordCalendarNextOffsetForRecords = (
  groups: RecordCalendarGroupByResult[],
): number | undefined => {
  const loadedRecordCountsOfIncompleteGroups = groups
    .filter(
      (group) =>
        isDefined(group.totalCount) && group.edges.length < group.totalCount,
    )
    .map((group) => group.edges.length);

  if (loadedRecordCountsOfIncompleteGroups.length === 0) {
    return undefined;
  }

  return Math.min(...loadedRecordCountsOfIncompleteGroups);
};
