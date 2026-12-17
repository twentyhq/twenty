import { BadRequestException, ValidationPipe } from '@nestjs/common';

import { GenerateTextInput } from 'src/engine/metadata-modules/ai/ai-generate-text/dtos/generate-text.input';

const validateBody = (body: unknown) =>
  new ValidationPipe().transform(body, {
    type: 'body',
    metatype: GenerateTextInput,
  });

describe('GenerateTextInput', () => {
  it('accepts string prompts', async () => {
    const body = {
      systemPrompt: 'You are helpful',
      userPrompt: 'Hello',
      modelId: 'some-model',
    };

    await expect(validateBody(body)).resolves.toEqual(body);
  });

  it('rejects a message array as userPrompt', async () => {
    await expect(
      validateBody({
        userPrompt: [
          {
            role: 'user',
            content: [
              {
                type: 'file',
                mediaType: 'text/plain',
                data: 'http://169.254.169.254/latest/meta-data/',
              },
            ],
          },
        ],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it.each([
    { systemPrompt: ['not a string'], userPrompt: 'Hello' },
    { userPrompt: 'Hello', modelId: { id: 'some-model' } },
    { userPrompt: '' },
    {},
  ])('rejects invalid body %j', async (body) => {
    await expect(validateBody(body)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
