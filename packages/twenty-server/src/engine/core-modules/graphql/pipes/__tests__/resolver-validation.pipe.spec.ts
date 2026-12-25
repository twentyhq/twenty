import { IsString } from 'class-validator';

import { ResolverValidationPipe } from 'src/engine/core-modules/graphql/pipes/resolver-validation.pipe';
import { UserInputError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';

class TestInput {
  @IsString()
  name: string;
}

describe('ResolverValidationPipe', () => {
  const pipe = new ResolverValidationPipe();
  const invalidValue = { name: 1 };

  it('should reject invalid arguments', async () => {
    await expect(
      pipe.transform(invalidValue, { type: 'body', metatype: TestInput }),
    ).rejects.toThrow(UserInputError);
  });

  it('should return valid arguments unchanged', async () => {
    const value = { name: 'name' };

    await expect(
      pipe.transform(value, { type: 'body', metatype: TestInput }),
    ).resolves.toBe(value);
  });

  it('should not validate values provided by the server, such as resolver parents', async () => {
    await expect(
      pipe.transform(invalidValue, { type: 'custom', metatype: TestInput }),
    ).resolves.toBe(invalidValue);
  });
});
