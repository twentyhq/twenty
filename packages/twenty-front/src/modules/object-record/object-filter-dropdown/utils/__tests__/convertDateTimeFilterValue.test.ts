import { Temporal } from 'temporal-polyfill';
import { RecordFilterOperand } from 'twenty-shared/types';

import { convertDateTimeFilterValue } from '@/object-record/object-filter-dropdown/utils/convertDateTimeFilterValue';

describe('convertDateTimeFilterValue', () => {
  it('keeps the day of an instant in the time zone for Is', () => {
    expect(
      convertDateTimeFilterValue({
        value: '2026-12-01T23:30:00Z',
        targetOperand: RecordFilterOperand.IS,
        timeZone: 'Europe/Paris',
      }),
    ).toBe('2026-12-02');
  });

  it('keeps a day as is for Is', () => {
    expect(
      convertDateTimeFilterValue({
        value: '2026-12-01',
        targetOperand: RecordFilterOperand.IS,
        timeZone: 'Europe/Paris',
      }),
    ).toBe('2026-12-01');
  });

  it('turns a day into an instant on that day in the time zone for other operands', () => {
    const value = convertDateTimeFilterValue({
      value: '2026-12-01',
      targetOperand: RecordFilterOperand.IS_AFTER,
      timeZone: 'Europe/Paris',
    });

    expect(
      Temporal.Instant.from(value ?? '')
        .toZonedDateTimeISO('Europe/Paris')
        .toPlainDate()
        .toString(),
    ).toBe('2026-12-01');
  });

  it('keeps an instant for other operands', () => {
    expect(
      convertDateTimeFilterValue({
        value: '2026-12-01T10:00:00Z',
        targetOperand: RecordFilterOperand.IS_BEFORE,
        timeZone: 'Europe/Paris',
      }),
    ).toBe('2026-12-01T10:00:00Z');
  });

  it('returns null for a value that is not a date', () => {
    expect(
      convertDateTimeFilterValue({
        value: 'not a date',
        targetOperand: RecordFilterOperand.IS,
        timeZone: 'Europe/Paris',
      }),
    ).toBeNull();
  });
});
