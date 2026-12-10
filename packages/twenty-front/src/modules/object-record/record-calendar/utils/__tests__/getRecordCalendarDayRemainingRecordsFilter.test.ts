import { Temporal } from 'temporal-polyfill';

import { getRecordCalendarDayRemainingRecordsFilter } from '@/object-record/record-calendar/utils/getRecordCalendarDayRemainingRecordsFilter';

describe('getRecordCalendarDayRemainingRecordsFilter', () => {
  it('keeps a date field to the day and leaves out loaded records', () => {
    expect(
      getRecordCalendarDayRemainingRecordsFilter({
        calendarFieldName: 'dueDate',
        isDateTimeField: false,
        day: Temporal.PlainDate.from('2026-12-10'),
        timeZone: 'Europe/Paris',
        loadedRecordIds: ['record-1', 'record-2'],
      }),
    ).toEqual({
      and: [
        { dueDate: { gte: '2026-12-10' } },
        { dueDate: { lt: '2026-12-11' } },
        { not: { id: { in: ['record-1', 'record-2'] } } },
      ],
    });
  });

  it('bounds a date time field by the day in the user time zone', () => {
    expect(
      getRecordCalendarDayRemainingRecordsFilter({
        calendarFieldName: 'createdAt',
        isDateTimeField: true,
        day: Temporal.PlainDate.from('2026-12-10'),
        timeZone: 'Europe/Paris',
        loadedRecordIds: ['record-1'],
      }),
    ).toEqual({
      and: [
        { createdAt: { gte: '2026-12-09T23:00:00Z' } },
        { createdAt: { lt: '2026-12-10T23:00:00Z' } },
        { not: { id: { in: ['record-1'] } } },
      ],
    });
  });
});
