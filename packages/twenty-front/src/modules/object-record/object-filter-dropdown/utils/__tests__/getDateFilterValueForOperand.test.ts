import { getDateFilterValueForOperand } from '@/object-record/object-filter-dropdown/utils/getDateFilterValueForOperand';
import { RecordFilterOperand } from 'twenty-shared/types';

const timeZone = 'Asia/Kolkata';

describe('getDateFilterValueForOperand', () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-09T10:00:00Z'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should turn a day into a one day range', () => {
    expect(
      getDateFilterValueForOperand({
        operand: RecordFilterOperand.IS_BETWEEN,
        previousOperand: RecordFilterOperand.IS,
        value: '2026-12-04',
        filterType: 'DATE',
        timeZone,
      }),
    ).toBe(JSON.stringify({ start: '2026-12-04', end: '2026-12-04' }));
  });

  it('should keep the start of a range, as a time for a date-time field', () => {
    const range = JSON.stringify({ start: '2026-12-01', end: '2026-12-31' });

    expect(
      getDateFilterValueForOperand({
        operand: RecordFilterOperand.IS_BEFORE,
        previousOperand: RecordFilterOperand.IS_BETWEEN,
        value: range,
        filterType: 'DATE',
        timeZone,
      }),
    ).toBe('2026-12-01');
    expect(
      getDateFilterValueForOperand({
        operand: RecordFilterOperand.IS_BEFORE,
        previousOperand: RecordFilterOperand.IS_BETWEEN,
        value: range,
        filterType: 'DATE_TIME',
        timeZone,
      }),
    ).toBe('2026-12-01T10:00:00Z');
  });

  it('should start from now when there was no date', () => {
    expect(
      getDateFilterValueForOperand({
        operand: RecordFilterOperand.IS_BEFORE,
        previousOperand: undefined,
        value: '',
        filterType: 'DATE',
        timeZone,
      }),
    ).toBe('2026-12-09');
    expect(
      getDateFilterValueForOperand({
        operand: RecordFilterOperand.IS_AFTER,
        previousOperand: undefined,
        value: '',
        filterType: 'DATE_TIME',
        timeZone,
      }),
    ).toBe('2026-12-09T10:00:00Z');
  });

  it('should switch a date-time between a day and a time around "Is"', () => {
    expect(
      getDateFilterValueForOperand({
        operand: RecordFilterOperand.IS,
        previousOperand: RecordFilterOperand.IS_BEFORE,
        value: '2026-12-30T18:30:00Z',
        filterType: 'DATE_TIME',
        timeZone,
      }),
    ).toBe('2026-12-31');
  });

  it('should keep the value otherwise', () => {
    expect(
      getDateFilterValueForOperand({
        operand: RecordFilterOperand.IS_AFTER,
        previousOperand: RecordFilterOperand.IS_BEFORE,
        value: '2026-12-30T18:30:00Z',
        filterType: 'DATE_TIME',
        timeZone,
      }),
    ).toBe('2026-12-30T18:30:00Z');
  });
});
