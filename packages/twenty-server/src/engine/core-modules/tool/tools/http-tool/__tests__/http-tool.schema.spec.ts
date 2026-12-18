import { toToolJsonSchema } from 'src/engine/core-modules/record-crud/utils/to-tool-json-schema.util';
import { HttpRequestInputZodSchema } from 'src/engine/core-modules/tool/tools/http-tool/http-tool.schema';

describe('HttpRequestInputZodSchema', () => {
  it('should accept number, boolean and empty header values as axios did', () => {
    expect(
      HttpRequestInputZodSchema.parse({
        url: 'https://api.example.com',
        method: 'GET',
        headers: { 'X-Count': 5, 'X-Flag': false, 'X-Empty': null },
      }),
    ).toEqual({
      url: 'https://api.example.com',
      method: 'GET',
      headers: { 'X-Count': '5', 'X-Flag': 'false' },
    });
  });

  it('should accept a request without headers', () => {
    expect(
      HttpRequestInputZodSchema.safeParse({
        url: 'https://api.example.com',
        method: 'GET',
      }).success,
    ).toBe(true);
  });

  it('should still advertise string header values to agents', () => {
    expect(toToolJsonSchema(HttpRequestInputZodSchema)).toMatchObject({
      properties: {
        headers: { type: 'object', additionalProperties: { type: 'string' } },
      },
    });
  });
});
