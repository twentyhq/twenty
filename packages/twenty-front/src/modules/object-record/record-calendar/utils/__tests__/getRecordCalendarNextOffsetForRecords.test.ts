import { type RecordCalendarGroupByResult } from '@/object-record/record-calendar/types/RecordCalendarGroupByResult';
import { getRecordCalendarNextOffsetForRecords } from '@/object-record/record-calendar/utils/getRecordCalendarNextOffsetForRecords';

const buildGroup = (
  loadedRecordCount: number,
  totalCount?: number,
): RecordCalendarGroupByResult => ({
  totalCount,
  edges: Array.from({ length: loadedRecordCount }, (_, index) => ({
    __typename: 'CompanyEdge',
    cursor: `${index}`,
    node: { __typename: 'Company', id: `record-${index}` },
  })),
});

describe('getRecordCalendarNextOffsetForRecords', () => {
  it('returns undefined when every day has all its records', () => {
    expect(
      getRecordCalendarNextOffsetForRecords([
        buildGroup(3, 3),
        buildGroup(10, 10),
      ]),
    ).toBeUndefined();
  });

  it('returns the loaded count of a day that has more records', () => {
    expect(
      getRecordCalendarNextOffsetForRecords([
        buildGroup(3, 3),
        buildGroup(10, 14),
      ]),
    ).toBe(10);
  });

  it('returns the smallest loaded count among days that have more records', () => {
    expect(
      getRecordCalendarNextOffsetForRecords([
        buildGroup(20, 25),
        buildGroup(10, 12),
        buildGroup(4, 4),
      ]),
    ).toBe(10);
  });

  it('ignores days without a total count', () => {
    expect(
      getRecordCalendarNextOffsetForRecords([buildGroup(10)]),
    ).toBeUndefined();
  });

  it('returns undefined when there are no days', () => {
    expect(getRecordCalendarNextOffsetForRecords([])).toBeUndefined();
  });
});
