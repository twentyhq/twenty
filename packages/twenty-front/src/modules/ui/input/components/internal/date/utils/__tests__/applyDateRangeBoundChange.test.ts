import { applyDateRangeBoundChange } from '@/ui/input/components/internal/date/utils/applyDateRangeBoundChange';

const dateRange = { start: '2026-12-01', end: '2026-12-31' };

describe('applyDateRangeBoundChange', () => {
  it('moves one bound inside the range', () => {
    expect(
      applyDateRangeBoundChange({
        dateRange,
        bound: 'end',
        date: '2026-12-15',
      }),
    ).toEqual({
      dateRange: { start: '2026-12-01', end: '2026-12-15' },
      isCrossingOtherBound: false,
    });
  });

  it('collapses the range when the start moves past the end', () => {
    expect(
      applyDateRangeBoundChange({
        dateRange,
        bound: 'start',
        date: '2027-01-05',
      }),
    ).toEqual({
      dateRange: { start: '2027-01-05', end: '2027-01-05' },
      isCrossingOtherBound: true,
    });
  });

  it('collapses the range when the end moves before the start', () => {
    expect(
      applyDateRangeBoundChange({
        dateRange,
        bound: 'end',
        date: '2026-11-20',
      }),
    ).toEqual({
      dateRange: { start: '2026-11-20', end: '2026-11-20' },
      isCrossingOtherBound: true,
    });
  });
});
