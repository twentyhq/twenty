import { type RecordCalendarGroupByResult } from '@/object-record/record-calendar/types/RecordCalendarGroupByResult';
import { mergeRecordCalendarGroupByPage } from '@/object-record/record-calendar/utils/mergeRecordCalendarGroupByPage';

const buildGroup = (
  day: string,
  recordIds: string[],
  totalCount?: number,
): RecordCalendarGroupByResult => ({
  groupByDimensionValues: [day],
  totalCount,
  edges: recordIds.map((recordId) => ({
    __typename: 'CompanyEdge',
    cursor: recordId,
    node: { __typename: 'Company', id: recordId },
  })),
});

const getRecordIds = (group: RecordCalendarGroupByResult) =>
  group.edges.map((edge) => edge.node.id);

describe('mergeRecordCalendarGroupByPage', () => {
  it('appends the page records to the matching day', () => {
    const [firstDay, secondDay] = mergeRecordCalendarGroupByPage({
      loadedGroups: [
        buildGroup('2026-12-10', ['a', 'b'], 3),
        buildGroup('2026-12-11', ['c'], 1),
      ],
      pageGroups: [
        buildGroup('2026-12-10', ['d'], 3),
        buildGroup('2026-12-11', [], 1),
      ],
      offsetForRecords: 2,
    });

    expect(getRecordIds(firstDay)).toEqual(['a', 'b', 'd']);
    expect(firstDay.totalCount).toBe(3);
    expect(getRecordIds(secondDay)).toEqual(['c']);
  });

  it('places the page at its offset instead of after records already loaded past it', () => {
    const [day] = mergeRecordCalendarGroupByPage({
      loadedGroups: [buildGroup('2026-12-10', ['a', 'b', 'c'], 5)],
      pageGroups: [buildGroup('2026-12-10', ['c', 'd', 'e'], 5)],
      offsetForRecords: 2,
    });

    expect(getRecordIds(day)).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('keeps days missing from the page unchanged', () => {
    const loadedGroup = buildGroup('2026-12-10', ['a'], 1);

    const [day] = mergeRecordCalendarGroupByPage({
      loadedGroups: [loadedGroup],
      pageGroups: [buildGroup('2026-12-11', ['b'], 1)],
      offsetForRecords: 1,
    });

    expect(day).toBe(loadedGroup);
  });
});
