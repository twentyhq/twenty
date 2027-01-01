import { ViewFilterOperand } from 'twenty-shared/types';

import { isRecordFilterValueTypedInline } from '@/views/editable-chip/utils/isRecordFilterValueTypedInline';

describe('isRecordFilterValueTypedInline', () => {
  it.each([
    ['TEXT', undefined, ViewFilterOperand.CONTAINS, true],
    ['NUMBER', undefined, ViewFilterOperand.GREATER_THAN_OR_EQUAL, true],
    ['ACTOR', undefined, ViewFilterOperand.CONTAINS, true],
    ['ACTOR', 'name', ViewFilterOperand.CONTAINS, true],
    ['ACTOR', 'source', ViewFilterOperand.IS, false],
    ['ACTOR', 'workspaceMemberId', ViewFilterOperand.IS, false],
    ['ADDRESS', 'addressCity', ViewFilterOperand.CONTAINS, true],
    ['ADDRESS', 'addressCountry', ViewFilterOperand.CONTAINS, false],
    ['CURRENCY', undefined, ViewFilterOperand.GREATER_THAN_OR_EQUAL, true],
    ['CURRENCY', 'amountMicros', ViewFilterOperand.LESS_THAN_OR_EQUAL, true],
    ['CURRENCY', 'currencyCode', ViewFilterOperand.IS, false],
    ['CURRENCY', 'amountMicros', ViewFilterOperand.IS_EMPTY, false],
    ['TEXT', undefined, ViewFilterOperand.IS_EMPTY, false],
    ['SELECT', undefined, ViewFilterOperand.IS, false],
    ['RELATION', undefined, ViewFilterOperand.IS, false],
    ['DATE', undefined, ViewFilterOperand.IS, false],
  ] as const)('%s %s %s → %s', (type, subFieldName, operand, expected) => {
    expect(
      isRecordFilterValueTypedInline({ type, subFieldName, operand }),
    ).toBe(expected);
  });
});
