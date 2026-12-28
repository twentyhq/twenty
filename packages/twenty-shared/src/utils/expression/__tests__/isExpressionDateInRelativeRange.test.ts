import { isExpressionDateInRelativeRange } from '@/utils/expression/isExpressionDateInRelativeRange';

describe('isExpressionDateInRelativeRange', () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date('2026-09-23T10:00:00.000Z'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should match the past days before today, without today', () => {
    expect(
      isExpressionDateInRelativeRange({
        value: '2026-09-16T00:00:00.000Z',
        direction: 'PAST',
        amount: 7,
        unit: 'DAY',
      }),
    ).toBe(true);
    expect(
      isExpressionDateInRelativeRange({
        value: '2026-09-15T23:59:59.000Z',
        direction: 'PAST',
        amount: 7,
        unit: 'DAY',
      }),
    ).toBe(false);
    expect(
      isExpressionDateInRelativeRange({
        value: '2026-09-23T08:00:00.000Z',
        direction: 'PAST',
        amount: 7,
        unit: 'DAY',
      }),
    ).toBe(false);
  });

  it('should match the next days after today', () => {
    expect(
      isExpressionDateInRelativeRange({
        value: '2026-09-24',
        direction: 'NEXT',
        amount: 2,
        unit: 'DAY',
      }),
    ).toBe(true);
    expect(
      isExpressionDateInRelativeRange({
        value: '2026-09-26',
        direction: 'NEXT',
        amount: 2,
        unit: 'DAY',
      }),
    ).toBe(false);
  });

  it('should match the current period whatever the amount', () => {
    expect(
      isExpressionDateInRelativeRange({
        value: '2026-09-01',
        direction: 'THIS',
        amount: 0,
        unit: 'MONTH',
      }),
    ).toBe(true);
    expect(
      isExpressionDateInRelativeRange({
        value: '2026-10-01',
        direction: 'THIS',
        amount: 1,
        unit: 'MONTH',
      }),
    ).toBe(false);
  });

  it('should not match a missing date or an unknown period', () => {
    expect(
      isExpressionDateInRelativeRange({
        value: null,
        direction: 'PAST',
        amount: 7,
        unit: 'DAY',
      }),
    ).toBe(false);
    expect(
      isExpressionDateInRelativeRange({
        value: '2026-09-20',
        direction: 'LAST',
        amount: 7,
        unit: 'DAY',
      }),
    ).toBe(false);
    expect(
      isExpressionDateInRelativeRange({
        value: '2026-09-20',
        direction: 'PAST',
        amount: 7,
        unit: 'FORTNIGHT',
      }),
    ).toBe(false);
    expect(
      isExpressionDateInRelativeRange({
        value: '2026-09-20',
        direction: 'PAST',
        amount: 0,
        unit: 'DAY',
      }),
    ).toBe(false);
  });

  it('should not match when the amount is empty', () => {
    expect(
      isExpressionDateInRelativeRange({
        value: '2026-09-20',
        direction: 'PAST',
        amount: null,
        unit: 'DAY',
      }),
    ).toBe(false);
    expect(
      isExpressionDateInRelativeRange({
        value: '2026-09-20',
        direction: 'NEXT',
        amount: null,
        unit: 'DAY',
      }),
    ).toBe(false);
  });

  // The faked now, 2026-09-23, is a Wednesday
  it('should start weeks on the given day, Monday when none is given', () => {
    const isInThisWeek = ({
      date,
      firstDayOfTheWeek,
    }: {
      date: string;
      firstDayOfTheWeek?: string | null;
    }) =>
      isExpressionDateInRelativeRange({
        value: date,
        direction: 'THIS',
        amount: 1,
        unit: 'WEEK',
        firstDayOfTheWeek,
      });

    expect(isInThisWeek({ date: '2026-09-20' })).toBe(false);
    expect(isInThisWeek({ date: '2026-09-21' })).toBe(true);
    expect(isInThisWeek({ date: '2026-09-27' })).toBe(true);
    expect(
      isInThisWeek({ date: '2026-09-20', firstDayOfTheWeek: 'MONDAY' }),
    ).toBe(false);
    expect(
      isInThisWeek({ date: '2026-09-20', firstDayOfTheWeek: 'SUNDAY' }),
    ).toBe(true);
    expect(
      isInThisWeek({ date: '2026-09-27', firstDayOfTheWeek: 'SUNDAY' }),
    ).toBe(false);
    expect(
      isInThisWeek({ date: '2026-09-19', firstDayOfTheWeek: 'SATURDAY' }),
    ).toBe(true);
    expect(
      isInThisWeek({ date: '2026-09-26', firstDayOfTheWeek: 'SATURDAY' }),
    ).toBe(false);
    expect(isInThisWeek({ date: '2026-09-21', firstDayOfTheWeek: null })).toBe(
      true,
    );
    expect(
      isInThisWeek({ date: '2026-09-21', firstDayOfTheWeek: 'FRIDAY' }),
    ).toBe(false);
  });

  it('should count past weeks from the given first day', () => {
    expect(
      isExpressionDateInRelativeRange({
        value: '2026-09-13',
        direction: 'PAST',
        amount: 1,
        unit: 'WEEK',
      }),
    ).toBe(false);
    expect(
      isExpressionDateInRelativeRange({
        value: '2026-09-13',
        direction: 'PAST',
        amount: 1,
        unit: 'WEEK',
        firstDayOfTheWeek: 'SUNDAY',
      }),
    ).toBe(true);
  });
});
