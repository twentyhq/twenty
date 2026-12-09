import { getDashboardDateFilterValueForOperand } from '@/page-layout/dashboard-filters/utils/getDashboardDateFilterValueForOperand';
import { ViewFilterOperand } from '~/generated-metadata/graphql';

const timeZone = 'Asia/Kolkata';

describe('getDashboardDateFilterValueForOperand', () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-09T10:00:00Z'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should clear the date for an operand that takes no value', () => {
    expect(
      getDashboardDateFilterValueForOperand({
        operand: ViewFilterOperand.IS_IN_PAST,
        previousValue: { operand: ViewFilterOperand.IS, value: '2026-12-04' },
        timeZone,
      }),
    ).toEqual({ operand: ViewFilterOperand.IS_IN_PAST, value: '' });
  });

  it('should start from today when there was no date', () => {
    expect(
      getDashboardDateFilterValueForOperand({
        operand: ViewFilterOperand.IS_BEFORE,
        previousValue: { operand: ViewFilterOperand.IS_IN_PAST, value: '' },
        timeZone,
      }),
    ).toEqual({ operand: ViewFilterOperand.IS_BEFORE, value: '2026-12-09' });
  });

  it('should keep a time between before and after', () => {
    expect(
      getDashboardDateFilterValueForOperand({
        operand: ViewFilterOperand.IS_AFTER,
        previousValue: {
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

  it('should reduce a time to its day in the viewer time zone for "Is"', () => {
    expect(
      getDashboardDateFilterValueForOperand({
        operand: ViewFilterOperand.IS,
        previousValue: {
          operand: ViewFilterOperand.IS_BEFORE,
          value: '2026-12-30T18:30:00Z',
        },
        timeZone,
      }),
    ).toEqual({ operand: ViewFilterOperand.IS, value: '2026-12-31' });
  });
});
