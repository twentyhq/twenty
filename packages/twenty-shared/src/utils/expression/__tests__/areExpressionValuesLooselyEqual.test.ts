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
    expect(areExpressionValuesLooselyEqual({ left: 5, right: '5' })).toBe(true);
    expect(areExpressionValuesLooselyEqual({ left: '5.0', right: 5 })).toBe(
      true,
    );
    expect(areExpressionValuesLooselyEqual({ left: true, right: '1' })).toBe(
      true,
    );
    expect(areExpressionValuesLooselyEqual({ left: 0, right: '' })).toBe(true);
    expect(areExpressionValuesLooselyEqual({ left: 5, right: '6' })).toBe(
      false,
    );
    expect(areExpressionValuesLooselyEqual({ left: true, right: 'true' })).toBe(
      false,
    );
  });

  it('should keep two texts, and nothing, strict', () => {
    expect(areExpressionValuesLooselyEqual({ left: '5', right: '5.0' })).toBe(
      false,
    );
    expect(
      areExpressionValuesLooselyEqual({ left: null, right: undefined }),
    ).toBe(true);
    expect(areExpressionValuesLooselyEqual({ left: null, right: 0 })).toBe(
      false,
    );
    expect(areExpressionValuesLooselyEqual({ left: null, right: '' })).toBe(
      false,
    );
  });

  it('should agree with the loose equality of JavaScript on every pair of values', () => {
    for (const left of VALUES) {
      for (const right of VALUES) {
        expect({
          left,
          right,
          areEqual: areExpressionValuesLooselyEqual({ left, right }),
        }).toEqual({
          left,
          right,
          areEqual: left == right,
        });
      }
    }
  });
});
