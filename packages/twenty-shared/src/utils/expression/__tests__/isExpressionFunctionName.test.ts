import { isExpressionFunctionName } from '@/utils/expression/isExpressionFunctionName';

describe('isExpressionFunctionName', () => {
  it('should accept an expression function', () => {
    expect(isExpressionFunctionName('isDefined')).toBe(true);
  });

  it('should refuse names inherited from Object.prototype', () => {
    expect(
      ['toString', 'constructor', '__proto__', 'hasOwnProperty'].filter(
        isExpressionFunctionName,
      ),
    ).toEqual([]);
  });
});
