import { getStricterDateFilterValue } from '@/page-layout/widgets/graph/utils/getStricterDateFilterValue';
import { ViewFilterOperand } from 'twenty-shared/types';

describe('getStricterDateFilterValue', () => {
  it('keeps the later instant for IS_AFTER', () => {
    expect(
      getStricterDateFilterValue({
        operand: ViewFilterOperand.IS_AFTER,
        currentValue: '2026-12-14T18:30:00Z',
        nextValue: '2026-12-01T00:00:00+05:30',
      }),
    ).toBe('2026-12-14T18:30:00Z');
  });

  it('keeps the earlier date for IS_BEFORE', () => {
    expect(
      getStricterDateFilterValue({
        operand: ViewFilterOperand.IS_BEFORE,
        currentValue: '2027-01-01',
        nextValue: '2026-12-20',
      }),
    ).toBe('2026-12-20');
  });

  it('keeps the next value for other operands and values it cannot compare', () => {
    expect(
      getStricterDateFilterValue({
        operand: ViewFilterOperand.IS,
        currentValue: '2026-12-14',
        nextValue: '2026-12-15',
      }),
    ).toBe('2026-12-15');
    expect(
      getStricterDateFilterValue({
        operand: ViewFilterOperand.IS_AFTER,
        currentValue: '2026-12-14',
        nextValue: '2026-12-01T00:00:00+05:30',
      }),
    ).toBe('2026-12-01T00:00:00+05:30');
  });
});
