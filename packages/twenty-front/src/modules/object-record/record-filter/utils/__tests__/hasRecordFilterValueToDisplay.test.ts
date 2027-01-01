import { ViewFilterOperand } from 'twenty-shared/types';

import { hasRecordFilterValueToDisplay } from '@/object-record/record-filter/utils/hasRecordFilterValueToDisplay';

describe('hasRecordFilterValueToDisplay', () => {
  it.each([
    {
      name: 'a filter with a value',
      operand: ViewFilterOperand.CONTAINS,
      value: 'acme',
      expected: true,
    },
    {
      name: 'a filter without a value',
      operand: ViewFilterOperand.CONTAINS,
      value: '',
      expected: false,
    },
    {
      name: 'a leftover value the condition ignores',
      operand: ViewFilterOperand.IS_EMPTY,
      value: 'acme',
      expected: false,
    },
  ])('returns $expected for $name', ({ operand, value, expected }) => {
    expect(hasRecordFilterValueToDisplay({ operand, value })).toBe(expected);
  });
});
