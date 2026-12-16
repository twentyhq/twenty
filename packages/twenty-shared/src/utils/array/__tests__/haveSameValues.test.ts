import { haveSameValues } from '@/utils/array/haveSameValues';

describe('haveSameValues', () => {
  it.each([
    [[], []],
    [
      ['a', 'b'],
      ['a', 'b'],
    ],
    [
      ['a', 'b'],
      ['b', 'a'],
    ],
    [
      ['a', 'a', 'b'],
      ['b', 'a'],
    ],
  ])('should return true for %j and %j', (arrayA, arrayB) => {
    expect(haveSameValues(arrayA, arrayB)).toBe(true);
  });

  it.each([
    [['a'], []],
    [['a', 'b'], ['a']],
    [
      ['a', 'b'],
      ['a', 'c'],
    ],
  ])('should return false for %j and %j', (arrayA, arrayB) => {
    expect(haveSameValues(arrayA, arrayB)).toBe(false);
    expect(haveSameValues(arrayB, arrayA)).toBe(false);
  });
});
