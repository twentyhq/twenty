import { getDashboardDateFilterValueForOperand } from '@/page-layout/dashboard-filters/utils/getDashboardDateFilterValueForOperand';
import { ViewFilterOperand } from '~/generated-metadata/graphql';

const timeZone = 'Asia/Kolkata';

describe('getDashboardDateFilterValueForOperand', () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-09T20:00:00Z'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should keep the date through an operand that takes no value', () => {
    expect(
      getDashboardDateFilterValueForOperand({
        operand: ViewFilterOperand.IS_IN_PAST,
        value: '2026-12-04',
        timeZone,
      }),
    ).toEqual({ operand: ViewFilterOperand.IS_IN_PAST, value: '2026-12-04' });
  });

  it('should start from today in the viewer time zone when there was no date', () => {
    expect(
      getDashboardDateFilterValueForOperand({
        operand: ViewFilterOperand.IS_BEFORE,
        value: '',
        timeZone,
      }),
    ).toEqual({ operand: ViewFilterOperand.IS_BEFORE, value: '2026-12-10' });
  });

  it('should turn a day into a one day range', () => {
    expect(
      getDashboardDateFilterValueForOperand({
        operand: ViewFilterOperand.IS_BETWEEN,
        value: '2026-12-04',
        timeZone,
      }),
    ).toEqual({
      operand: ViewFilterOperand.IS_BETWEEN,
      value: JSON.stringify({ start: '2026-12-04', end: '2026-12-04' }),
    });
  });

  it('should keep the start of a range when switching to a single day', () => {
    expect(
      getDashboardDateFilterValueForOperand({
        operand: ViewFilterOperand.IS,
        value: JSON.stringify({ start: '2026-12-01', end: '2026-12-31' }),
        timeZone,
      }),
    ).toEqual({ operand: ViewFilterOperand.IS, value: '2026-12-01' });
  });

  it('should keep the start of a range when switching to before', () => {
    expect(
      getDashboardDateFilterValueForOperand({
        operand: ViewFilterOperand.IS_BEFORE,
        value: JSON.stringify({ start: '2026-12-01', end: '2026-12-31' }),
        timeZone,
      }),
    ).toEqual({ operand: ViewFilterOperand.IS_BEFORE, value: '2026-12-01' });
  });

  it('should turn a time into a range of its day in the viewer time zone', () => {
    expect(
      getDashboardDateFilterValueForOperand({
        operand: ViewFilterOperand.IS_BETWEEN,
        value: '2026-12-30T18:30:00Z',
        timeZone,
      }),
    ).toEqual({
      operand: ViewFilterOperand.IS_BETWEEN,
      value: JSON.stringify({ start: '2026-12-31', end: '2026-12-31' }),
    });
  });

  it('should keep a time as written between before and after', () => {
    expect(
      getDashboardDateFilterValueForOperand({
        operand: ViewFilterOperand.IS_AFTER,
        value: '2026-12-30T18:30:00.000Z',
        timeZone,
      }),
    ).toEqual({
      operand: ViewFilterOperand.IS_AFTER,
      value: '2026-12-30T18:30:00.000Z',
    });
  });

  it('should reduce a time to its day in the viewer time zone', () => {
    expect(
      getDashboardDateFilterValueForOperand({
        operand: ViewFilterOperand.IS,
        value: '2026-12-30T18:30:00Z',
        timeZone,
      }),
    ).toEqual({ operand: ViewFilterOperand.IS, value: '2026-12-31' });
  });
});
