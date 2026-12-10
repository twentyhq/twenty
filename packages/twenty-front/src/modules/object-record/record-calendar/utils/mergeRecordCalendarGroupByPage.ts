import { type RecordCalendarGroupByResult } from '@/object-record/record-calendar/types/RecordCalendarGroupByResult';
import { isDefined } from 'twenty-shared/utils';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const mergeRecordCalendarGroupByPage = ({
  loadedGroups,
  pageGroups,
  offsetForRecords,
}: {
  loadedGroups: RecordCalendarGroupByResult[];
  pageGroups: RecordCalendarGroupByResult[];
  offsetForRecords: number;
}): RecordCalendarGroupByResult[] =>
  loadedGroups.map((loadedGroup) => {
    const pageGroup = pageGroups.find((group) =>
      isDeeplyEqual(
        group.groupByDimensionValues,
        loadedGroup.groupByDimensionValues,
      ),
    );

    if (!isDefined(pageGroup)) {
      return loadedGroup;
    }

    return {
      ...loadedGroup,
      edges: [
        ...loadedGroup.edges.slice(0, offsetForRecords),
        ...pageGroup.edges,
      ],
    };
  });
