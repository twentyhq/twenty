import { getRecordCalendarRecordCountByDay } from '@/object-record/record-calendar/utils/getRecordCalendarRecordCountByDay';

describe('getRecordCalendarRecordCountByDay', () => {
  it('maps each day to its total record count', () => {
    expect(
      getRecordCalendarRecordCountByDay([
        { groupByDimensionValues: ['2026-12-10'], totalCount: 14, edges: [] },
        { groupByDimensionValues: ['2026-12-11'], totalCount: 3, edges: [] },
      ]),
    ).toEqual({ '2026-12-10': 14, '2026-12-11': 3 });
  });

  it('skips groups without a day or a total count', () => {
    expect(
      getRecordCalendarRecordCountByDay([
        { groupByDimensionValues: [null], totalCount: 2, edges: [] },
        { groupByDimensionValues: ['2026-12-11'], edges: [] },
      ]),
    ).toEqual({});
  });
});
