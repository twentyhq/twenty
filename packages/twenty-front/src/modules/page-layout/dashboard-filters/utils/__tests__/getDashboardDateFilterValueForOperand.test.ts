import { getDashboardDateFilterValueForOperand } from '@/page-layout/dashboard-filters/utils/getDashboardDateFilterValueForOperand';
import { ViewFilterOperand } from '~/generated-metadata/graphql';

const timeZone = 'Asia/Kolkata';

describe('getDashboardDateFilterValueForOperand', () => {
  it('should need no date for an operand that takes no value', () => {
    expect(
      getDashboardDateFilterValueForOperand({
        operand: ViewFilterOperand.IS_IN_PAST,
        value: { operand: ViewFilterOperand.IS, value: '2026-12-04' },
        timeZone,
      }),
    ).toEqual({ operand: ViewFilterOperand.IS_IN_PAST, value: '' });
  });

  it('should have no value yet when a date is expected and none was picked', () => {
    expect(
      getDashboardDateFilterValueForOperand({
        operand: ViewFilterOperand.IS,
        value: null,
        timeZone,
      }),
    ).toBeUndefined();
    expect(
      getDashboardDateFilterValueForOperand({
        operand: ViewFilterOperand.IS_BEFORE,
        value: { operand: ViewFilterOperand.IS_TODAY, value: '' },
        timeZone,
      }),
    ).toBeUndefined();
  });

  it('should turn a picked day into a one day range', () => {
    expect(
      getDashboardDateFilterValueForOperand({
        operand: ViewFilterOperand.IS_BETWEEN,
        value: { operand: ViewFilterOperand.IS, value: '2026-12-04' },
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
        value: {
          operand: ViewFilterOperand.IS_BETWEEN,
          value: JSON.stringify({ start: '2026-12-01', end: '2026-12-31' }),
        },
        timeZone,
      }),
    ).toEqual({ operand: ViewFilterOperand.IS, value: '2026-12-01' });
  });

  it('should keep the picked time between before and after', () => {
    expect(
      getDashboardDateFilterValueForOperand({
        operand: ViewFilterOperand.IS_AFTER,
        value: {
          operand: ViewFilterOperand.IS_BEFORE,
          value: '2026-12-30T18:30:00Z',
        },
        timeZone,
      }),
    ).toEqual({
      operand: ViewFilterOperand.IS_AFTER,
      value: '2026-12-30T18:30:00Z',
    });
  });

  it('should reduce a picked time to its day in the viewer time zone', () => {
    expect(
      getDashboardDateFilterValueForOperand({
        operand: ViewFilterOperand.IS,
        value: {
          operand: ViewFilterOperand.IS_BEFORE,
          value: '2026-12-30T18:30:00Z',
        },
        timeZone,
      }),
    ).toEqual({ operand: ViewFilterOperand.IS, value: '2026-12-31' });
  });
});
