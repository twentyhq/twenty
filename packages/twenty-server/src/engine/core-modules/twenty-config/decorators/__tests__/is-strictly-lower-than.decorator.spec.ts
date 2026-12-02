import { validateSync } from 'class-validator';

import { IsStrictlyLowerThan } from 'src/engine/core-modules/twenty-config/decorators/is-strictly-lower-than.decorator';

describe('IsStrictlyLowerThan', () => {
  class ConfigVariables {
    @IsStrictlyLowerThan('upperBound')
    lowerBound: unknown;

    upperBound: unknown;
  }

  const validate = (lowerBound: unknown, upperBound: unknown) =>
    validateSync(
      Object.assign(new ConfigVariables(), { lowerBound, upperBound }),
    );

  it('should accept a value strictly lower than the related property', () => {
    expect(validate(7, 14)).toHaveLength(0);
  });

  it.each([
    ['equal', 14, 14],
    ['greater', 21, 14],
    ['not a number', '7', 14],
    ['compared to a missing value', 7, undefined],
  ])('should reject a value that is %s', (_case, lowerBound, upperBound) => {
    expect(validate(lowerBound, upperBound)).toHaveLength(1);
  });
});
