import { getDeclaredOutputSchema } from '@/logic-function/get-declared-output-schema';

describe('getDeclaredOutputSchema', () => {
  it('returns undefined when nothing is declared', () => {
    expect(getDeclaredOutputSchema(undefined)).toBeUndefined();
    expect(getDeclaredOutputSchema(null)).toBeUndefined();
  });

  it('returns undefined when the declaration yields no fields', () => {
    expect(getDeclaredOutputSchema([])).toBeUndefined();
    expect(getDeclaredOutputSchema([{ type: 'string' }])).toBeUndefined();
    expect(
      getDeclaredOutputSchema([{ type: 'object', properties: {} }]),
    ).toBeUndefined();
  });

  it('returns the output schema of a populated object declaration', () => {
    const outputSchema = getDeclaredOutputSchema([
      { type: 'object', properties: { chatId: { type: 'string' } } },
    ]);

    expect(Object.keys(outputSchema ?? {})).toEqual(['chatId']);
  });

  it('gives declared arrays a sample item so iterators can infer item fields', () => {
    const outputSchema = getDeclaredOutputSchema([
      {
        type: 'object',
        properties: {
          channels: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                position: { type: 'number' },
              },
            },
          },
          tags: { type: 'array' },
        },
      },
    ]);

    expect(outputSchema?.channels).toMatchObject({
      isLeaf: true,
      type: 'array',
      value: [{ id: '', position: 0 }],
    });
    expect(outputSchema?.tags).toMatchObject({ type: 'array', value: null });
  });
});
