import { type RecordCalendarGroupByResult } from '@/object-record/record-calendar/types/RecordCalendarGroupByResult';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

export const getRecordCalendarRecordCountByDay = (
  groups: RecordCalendarGroupByResult[],
): Record<string, number> =>
  Object.fromEntries(
    groups.flatMap((group) => {
      const day = group.groupByDimensionValues?.[0];

      return isNonEmptyString(day) && isDefined(group.totalCount)
        ? [[day, group.totalCount]]
        : [];
    }),
  );
