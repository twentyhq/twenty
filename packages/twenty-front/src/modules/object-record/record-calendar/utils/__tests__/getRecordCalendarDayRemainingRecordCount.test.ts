import { getRecordCalendarDayRemainingRecordCount } from '@/object-record/record-calendar/utils/getRecordCalendarDayRemainingRecordCount';

describe('getRecordCalendarDayRemainingRecordCount', () => {
  it('counts the loaded records past the visible limit of a collapsed day', () => {
    expect(
      getRecordCalendarDayRemainingRecordCount({
        totalCount: 7,
        loadedRecordCount: 7,
        isExpanded: false,
      }),
    ).toBe(2);
  });

  it('counts records the server has not sent yet', () => {
    expect(
      getRecordCalendarDayRemainingRecordCount({
        totalCount: 14,
        loadedRecordCount: 10,
        isExpanded: false,
      }),
    ).toBe(9);
    expect(
      getRecordCalendarDayRemainingRecordCount({
        totalCount: 14,
        loadedRecordCount: 10,
        isExpanded: true,
      }),
    ).toBe(4);
  });

  it('returns zero once an expanded day shows every record', () => {
    expect(
      getRecordCalendarDayRemainingRecordCount({
        totalCount: 7,
        loadedRecordCount: 7,
        isExpanded: true,
      }),
    ).toBe(0);
  });

  it('relies on the loaded records when they outnumber the total', () => {
    expect(
      getRecordCalendarDayRemainingRecordCount({
        totalCount: 6,
        loadedRecordCount: 8,
        isExpanded: false,
      }),
    ).toBe(3);
  });

  it('relies on the loaded records without a total', () => {
    expect(
      getRecordCalendarDayRemainingRecordCount({
        loadedRecordCount: 3,
        isExpanded: false,
      }),
    ).toBe(0);
  });
});
