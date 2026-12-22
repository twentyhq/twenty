import { ViewFilterOperand } from 'twenty-shared/types';

import { getOperandSegmentLabel } from '@/object-record/object-filter-dropdown/utils/getOperandSegmentLabel';

describe('getOperandSegmentLabel', () => {
  it.each([
    [ViewFilterOperand.IS, 'is'],
    [ViewFilterOperand.DOES_NOT_CONTAIN, "doesn't contain"],
    [ViewFilterOperand.GREATER_THAN_OR_EQUAL, '≥'],
    [ViewFilterOperand.IS_BEFORE, 'is before'],
    [ViewFilterOperand.IS_AFTER, 'is after or equal'],
    [ViewFilterOperand.IS_BETWEEN, 'is between'],
    [ViewFilterOperand.IS_EMPTY, 'is empty'],
    [ViewFilterOperand.VECTOR_SEARCH, ''],
    [undefined, ''],
  ])('labels %s as "%s"', (operand, expectedLabel) => {
    expect(getOperandSegmentLabel({ operand })).toBe(expectedLabel);
  });

  it('appends the time zone to today', () => {
    expect(
      getOperandSegmentLabel({
        operand: ViewFilterOperand.IS_TODAY,
        timeZoneAbbreviation: 'CET',
      }),
    ).toBe('is today (CET)');
  });
});
