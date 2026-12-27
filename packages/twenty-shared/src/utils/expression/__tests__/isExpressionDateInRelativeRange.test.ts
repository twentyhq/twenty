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
      isExpressionDateInRelativeRange(
        '2026-09-16T00:00:00.000Z',
        'PAST',
        7,
        'DAY',
      ),
    ).toBe(true);
    expect(
      isExpressionDateInRelativeRange(
        '2026-09-15T23:59:59.000Z',
        'PAST',
        7,
        'DAY',
      ),
    ).toBe(false);
    expect(
      isExpressionDateInRelativeRange(
        '2026-09-23T08:00:00.000Z',
        'PAST',
        7,
        'DAY',
      ),
    ).toBe(false);
  });

  it('should match the next days after today', () => {
    expect(
      isExpressionDateInRelativeRange('2026-09-24', 'NEXT', 2, 'DAY'),
    ).toBe(true);
    expect(
      isExpressionDateInRelativeRange('2026-09-26', 'NEXT', 2, 'DAY'),
    ).toBe(false);
  });

  it('should match the current period whatever the amount', () => {
    expect(
      isExpressionDateInRelativeRange('2026-09-01', 'THIS', 0, 'MONTH'),
    ).toBe(true);
    expect(
      isExpressionDateInRelativeRange('2026-10-01', 'THIS', 1, 'MONTH'),
    ).toBe(false);
  });

  it('should not match a missing date or an unknown period', () => {
    expect(isExpressionDateInRelativeRange(null, 'PAST', 7, 'DAY')).toBe(false);
    expect(
      isExpressionDateInRelativeRange('2026-09-20', 'LAST', 7, 'DAY'),
    ).toBe(false);
    expect(
      isExpressionDateInRelativeRange('2026-09-20', 'PAST', 7, 'FORTNIGHT'),
    ).toBe(false);
    expect(
      isExpressionDateInRelativeRange('2026-09-20', 'PAST', 0, 'DAY'),
    ).toBe(false);
  });

  it('should not match when the amount is empty', () => {
    expect(
      isExpressionDateInRelativeRange('2026-09-20', 'PAST', null, 'DAY'),
    ).toBe(false);
    expect(
      isExpressionDateInRelativeRange('2026-09-20', 'NEXT', null, 'DAY'),
    ).toBe(false);
  });

  // 2026-09-23 is a Wednesday
  it('should start weeks on the given day, Monday when none is given', () => {
    const isInThisWeek = (date: string, firstDayOfTheWeek?: unknown) =>
      isExpressionDateInRelativeRange(
        date,
        'THIS',
        1,
        'WEEK',
        firstDayOfTheWeek,
      );

    expect(isInThisWeek('2026-09-20')).toBe(false);
    expect(isInThisWeek('2026-09-21')).toBe(true);
    expect(isInThisWeek('2026-09-27')).toBe(true);
    expect(isInThisWeek('2026-09-20', 'MONDAY')).toBe(false);
    expect(isInThisWeek('2026-09-20', 'SUNDAY')).toBe(true);
    expect(isInThisWeek('2026-09-27', 'SUNDAY')).toBe(false);
    expect(isInThisWeek('2026-09-19', 'SATURDAY')).toBe(true);
    expect(isInThisWeek('2026-09-26', 'SATURDAY')).toBe(false);
    expect(isInThisWeek('2026-09-21', null)).toBe(true);
    expect(isInThisWeek('2026-09-21', 'FRIDAY')).toBe(false);
  });

  it('should count past weeks from the given first day', () => {
    expect(
      isExpressionDateInRelativeRange('2026-09-13', 'PAST', 1, 'WEEK'),
    ).toBe(false);
    expect(
      isExpressionDateInRelativeRange(
        '2026-09-13',
        'PAST',
        1,
        'WEEK',
        'SUNDAY',
      ),
    ).toBe(true);
  });
});
