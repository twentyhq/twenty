import { CalendarStartDay } from '@/constants';
import { FirstDayOfTheWeek } from '@/types';
import { convertCalendarStartDayNonIsoNumberToFirstDayOfTheWeek } from '@/utils/filter/dates/utils/convertCalendarStartDayNonIsoNumberToFirstDayOfTheWeek';
import { convertFirstDayOfTheWeekToCalendarStartDayNumber } from '@/utils/filter/dates/utils/convertFirstDayOfTheWeekToCalendarStartDayNumber';

describe('convertCalendarStartDayNonIsoNumberToFirstDayOfTheWeek', () => {
  it('should convert MONDAY', () => {
    expect(
      convertCalendarStartDayNonIsoNumberToFirstDayOfTheWeek(
        CalendarStartDay.MONDAY,
        FirstDayOfTheWeek.SUNDAY,
      ),
    ).toBe(FirstDayOfTheWeek.MONDAY);
  });

  it('should convert SATURDAY', () => {
    expect(
      convertCalendarStartDayNonIsoNumberToFirstDayOfTheWeek(
        CalendarStartDay.SATURDAY,
        FirstDayOfTheWeek.SUNDAY,
      ),
    ).toBe(FirstDayOfTheWeek.SATURDAY);
  });

  it('should convert SUNDAY', () => {
    expect(
      convertCalendarStartDayNonIsoNumberToFirstDayOfTheWeek(
        CalendarStartDay.SUNDAY,
        FirstDayOfTheWeek.MONDAY,
      ),
    ).toBe(FirstDayOfTheWeek.SUNDAY);
  });

  it('should use system default for SYSTEM', () => {
    expect(
      convertCalendarStartDayNonIsoNumberToFirstDayOfTheWeek(
        CalendarStartDay.SYSTEM,
        FirstDayOfTheWeek.SATURDAY,
      ),
    ).toBe(FirstDayOfTheWeek.SATURDAY);
  });
});

describe('convertFirstDayOfTheWeekToCalendarStartDayNumber', () => {
  it('should convert MONDAY', () => {
    expect(
      convertFirstDayOfTheWeekToCalendarStartDayNumber(
        FirstDayOfTheWeek.MONDAY,
      ),
    ).toBe(CalendarStartDay.MONDAY);
  });

  it('should convert SATURDAY', () => {
    expect(
      convertFirstDayOfTheWeekToCalendarStartDayNumber(
        FirstDayOfTheWeek.SATURDAY,
      ),
    ).toBe(CalendarStartDay.SATURDAY);
  });

  it('should convert SUNDAY', () => {
    expect(
      convertFirstDayOfTheWeekToCalendarStartDayNumber(
        FirstDayOfTheWeek.SUNDAY,
      ),
    ).toBe(CalendarStartDay.SUNDAY);
  });
});
