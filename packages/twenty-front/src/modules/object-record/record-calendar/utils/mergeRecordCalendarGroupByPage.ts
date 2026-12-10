import { type RecordCalendarGroupByResult } from '@/object-record/record-calendar/types/RecordCalendarGroupByResult';
import { isDefined } from 'twenty-shared/utils';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const mergeRecordCalendarGroupByPage = ({
  loadedGroups,
  pageGroups,
}: {
  loadedGroups: RecordCalendarGroupByResult[];
  pageGroups: RecordCalendarGroupByResult[];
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

    const loadedRecordIds = new Set(
      loadedGroup.edges.map((edge) => edge.node.id),
    );

    return {
      ...loadedGroup,
      edges: [
        ...loadedGroup.edges,
        ...pageGroup.edges.filter((edge) => !loadedRecordIds.has(edge.node.id)),
      ],
    };
  });
