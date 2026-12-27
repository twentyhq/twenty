import { areExpressionValuesLooselyEqual } from '@/utils/expression/areExpressionValuesLooselyEqual';

const VALUES = [
  'abc',
  '',
  ' ',
  '5',
  '5.0',
  '0',
  'true',
  'false',
  '1',
  'null',
  'a,b',
  '[object Object]',
  0,
  1,
  5,
  -1,
  Number.NaN,
  true,
  false,
  null,
  undefined,
  [],
  ['a', 'b'],
  [5],
  {},
  { a: 1 },
];

describe('areExpressionValuesLooselyEqual', () => {
  it('should read a number or a boolean and the text that writes it alike', () => {
    expect(areExpressionValuesLooselyEqual(5, '5')).toBe(true);
    expect(areExpressionValuesLooselyEqual('5.0', 5)).toBe(true);
    expect(areExpressionValuesLooselyEqual(true, '1')).toBe(true);
    expect(areExpressionValuesLooselyEqual(0, '')).toBe(true);
    expect(areExpressionValuesLooselyEqual(5, '6')).toBe(false);
    expect(areExpressionValuesLooselyEqual(true, 'true')).toBe(false);
  });

  it('should keep two texts, and nothing, strict', () => {
    expect(areExpressionValuesLooselyEqual('5', '5.0')).toBe(false);
    expect(areExpressionValuesLooselyEqual(null, undefined)).toBe(true);
    expect(areExpressionValuesLooselyEqual(null, 0)).toBe(false);
    expect(areExpressionValuesLooselyEqual(null, '')).toBe(false);
  });

  it('should agree with the loose equality of JavaScript on every pair of values', () => {
    for (const left of VALUES) {
      for (const right of VALUES) {
        expect({
          left,
          right,
          areEqual: areExpressionValuesLooselyEqual(left, right),
        }).toEqual({
          left,
          right,
          areEqual: left == right,
        });
      }
    }
  });
});
