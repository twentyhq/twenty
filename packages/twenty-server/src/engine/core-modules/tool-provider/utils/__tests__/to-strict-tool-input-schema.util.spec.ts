import { z } from 'zod';

import { toStrictToolInputSchema } from 'src/engine/core-modules/tool-provider/utils/to-strict-tool-input-schema.util';

describe('toStrictToolInputSchema', () => {
  it('should reject an unknown argument instead of dropping it', () => {
    const strictSchema = toStrictToolInputSchema(
      z.object({ name: z.string() }),
    );

    const result = strictSchema.safeParse({ name: 'Deals', type: 'KANBAN' });

    expect(result.success).toBe(false);
    expect(z.prettifyError(result.error as z.ZodError)).toContain('type');
  });

  it('should keep accepting the declared arguments', () => {
    const strictSchema = toStrictToolInputSchema(
      z.object({ name: z.string() }),
    );

    expect(strictSchema.parse({ name: 'Deals' })).toEqual({ name: 'Deals' });
  });

  it('should leave a schema that declares extra keys open', () => {
    const strictSchema = toStrictToolInputSchema(
      z.object({ name: z.string() }).catchall(z.unknown()),
    );

    expect(strictSchema.safeParse({ name: 'Deals', extra: 1 }).success).toBe(
      true,
    );
  });

  it('should make every variant of a discriminated union strict', () => {
    const strictSchema = toStrictToolInputSchema(
      z
        .discriminatedUnion('type', [
          z.object({ type: z.literal('LINK'), url: z.string() }),
          z.object({ type: z.literal('FOLDER'), name: z.string() }),
        ])
        .describe('A menu item'),
    );

    expect(
      strictSchema.safeParse({ type: 'LINK', url: 'https://twenty.com' })
        .success,
    ).toBe(true);
    expect(
      strictSchema.safeParse({ type: 'FOLDER', name: 'A', url: 'x' }).success,
    ).toBe(false);
    expect(strictSchema.description).toBe('A menu item');
  });
});
