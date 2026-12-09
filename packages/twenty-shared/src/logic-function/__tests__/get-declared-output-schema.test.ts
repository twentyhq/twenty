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
});
