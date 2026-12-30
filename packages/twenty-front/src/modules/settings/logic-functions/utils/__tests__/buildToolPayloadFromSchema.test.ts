import { buildToolPayloadFromSchema } from '@/settings/logic-functions/utils/buildToolPayloadFromSchema';

describe('buildToolPayloadFromSchema', () => {
  it('returns an empty object when no schema is provided', () => {
    expect(buildToolPayloadFromSchema()).toEqual({});
    expect(buildToolPayloadFromSchema({})).toEqual({});
  });

  it('uses defaults when present', () => {
    expect(
      buildToolPayloadFromSchema({
        properties: {
          first: { type: 'string', default: 'hello' },
          second: { type: 'number', default: 42 },
        },
      }),
    ).toEqual({ first: 'hello', second: 42 });
  });

  it('falls back to type-specific sample values', () => {
    expect(
      buildToolPayloadFromSchema({
        properties: {
          a: { type: 'string' },
          b: { type: 'number' },
          c: { type: 'integer' },
          d: { type: 'boolean' },
          e: { type: 'array' },
          f: { type: 'object' },
          g: {},
        },
      }),
    ).toEqual({ a: '', b: 0, c: 0, d: false, e: [], f: {}, g: null });
  });
});
