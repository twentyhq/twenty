import { getMicrosoftCalendarEventStartTime } from 'src/modules/calendar/calendar-event-import-manager/drivers/microsoft-calendar/utils/get-microsoft-calendar-event-start-time.util';

describe('getMicrosoftCalendarEventStartTime', () => {
  it('should read a Graph start time without offset as UTC', () => {
    expect(
      getMicrosoftCalendarEventStartTime({
        start: { dateTime: '2026-12-25T10:00:00.0000000', timeZone: 'UTC' },
      }),
    ).toBe(Date.parse('2026-12-25T10:00:00Z'));
  });

  it('should return null for an event without a start', () => {
    expect(getMicrosoftCalendarEventStartTime({ start: null })).toBeNull();
  });
});
