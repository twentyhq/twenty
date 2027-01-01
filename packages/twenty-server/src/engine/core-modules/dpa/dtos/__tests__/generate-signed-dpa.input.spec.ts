import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { GenerateSignedDpaInput } from 'src/engine/core-modules/dpa/dtos/generate-signed-dpa.input';

describe('GenerateSignedDpaInput', () => {
  const validInput = {
    customerLegalEntityName: 'Acme Inc.',
    signatoryName: 'Jane Doe',
    signatoryTitle: 'CEO',
  };

  const validateInput = (input: Record<string, string>) =>
    validate(plainToInstance(GenerateSignedDpaInput, input));

  it('accepts a filled-in signature', async () => {
    expect(await validateInput(validInput)).toEqual([]);
  });

  it.each(['customerLegalEntityName', 'signatoryName', 'signatoryTitle'])(
    'rejects a %s made only of whitespace',
    async (property) => {
      expect(await validateInput({ ...validInput, [property]: '   ' })).toEqual(
        [expect.objectContaining({ property })],
      );
    },
  );

  it('rejects an empty signatory name', async () => {
    expect(await validateInput({ ...validInput, signatoryName: '' })).toEqual([
      expect.objectContaining({ property: 'signatoryName' }),
    ]);
  });
});
