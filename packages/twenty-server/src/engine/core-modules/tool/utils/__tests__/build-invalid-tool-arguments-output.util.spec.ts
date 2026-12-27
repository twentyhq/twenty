import { z } from 'zod';

import { buildInvalidToolArgumentsOutput } from 'src/engine/core-modules/tool/utils/build-invalid-tool-arguments-output.util';

const validate = (schema: z.ZodType, input: unknown) => {
  const parsed = schema.safeParse(input);

  if (parsed.success) {
    throw new Error('Expected invalid input');
  }

  return buildInvalidToolArgumentsOutput({
    toolName: 'lookup',
    error: parsed.error,
  });
};

describe('buildInvalidToolArgumentsOutput', () => {
  it('names the invalid paths without exposing the input or losing unrelated arguments', () => {
    const output = validate(
      z.object({
        rows: z.array(z.object({ id: z.uuid() })),
        limit: z.number().int().positive('expected a positive integer'),
        filter: z.string(),
      }),
      { rows: [{ id: 'private-id' }], limit: 0, filter: 'private-filter' },
    );

    expect(output.success).toBe(false);
    expect(output.error).toContain('lookup did not run');
    expect(output.error).toContain('rows[0].id: expected uuid');
    expect(output.error).toContain('limit: expected a positive integer');
    expect(output.error).toContain('keep the others unchanged');
    expect(output.error).not.toContain('private');
  });

  it('retains schema corrections while bounding long lists', () => {
    const output = validate(
      z.array(z.string().refine(() => false, 'Provide exactly one key')),
      Array(12).fill('secret'),
    );

    expect(output.error).toContain('[2]: Provide exactly one key');
    expect(output.error).not.toContain('[3]');
    expect(output.error).toContain('9 more validation issues');
  });

  it('keeps actionable format constraints instead of exposing the regex', () => {
    const output = validate(
      z.object({
        paths: z.array(z.string().regex(/^\$/, 'Start the path with $')),
      }),
      { paths: ['private'] },
    );

    expect(output.error).toContain('paths[0]: Start the path with $');
    expect(output.error).not.toContain('private');
  });

  it('does not forward arbitrary validator errors', () => {
    const output = buildInvalidToolArgumentsOutput({
      toolName: 'lookup',
      error: new Error('Rejected input: private'),
    });

    expect(output.error).toContain('Check the input schema');
    expect(output.error).not.toContain('private');
  });
});
