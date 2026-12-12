import { makeRestApiRequest } from 'test/integration/rest/utils/make-rest-api-request.util';

describe('AI generate-text REST endpoint', () => {
  it.each([
    {
      field: 'userPrompt',
      body: {
        userPrompt: [
          {
            role: 'user',
            content: [{ type: 'image', image: 'http://127.0.0.1/secret' }],
          },
        ],
      },
    },
    {
      field: 'systemPrompt',
      body: { userPrompt: 'Hello', systemPrompt: { role: 'system' } },
    },
  ])('should reject a non-string $field with 400', async ({ body }) => {
    const response = await makeRestApiRequest({
      method: 'post',
      path: '/ai/generate-text',
      body,
    });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('BadRequestException');
  });
});
