import { isFilterValueTypedAsText } from '@/object-record/record-filter/utils/isFilterValueTypedAsText';

describe('isFilterValueTypedAsText', () => {
  it.each([
    ['TEXT', undefined, true],
    ['NUMBER', undefined, true],
    ['ACTOR', undefined, true],
    ['ACTOR', 'name', true],
    ['ACTOR', 'source', false],
    ['ACTOR', 'workspaceMemberId', false],
    ['ADDRESS', 'addressCity', true],
    ['ADDRESS', 'addressCountry', false],
    ['CURRENCY', undefined, true],
    ['CURRENCY', 'amountMicros', true],
    ['CURRENCY', 'currencyCode', false],
    ['SELECT', undefined, false],
    ['RELATION', undefined, false],
    ['DATE', undefined, false],
  ] as const)('%s %s → %s', (type, subFieldName, expected) => {
    expect(isFilterValueTypedAsText({ type, subFieldName })).toBe(expected);
  });
});
