import { z } from 'zod';

import { toSchemaRefusingUndeclaredKeys } from 'src/database/commands/upgrade-version-command/2-73/utils/to-schema-refusing-undeclared-keys.util';

const NODE_SCHEMA = z.object({
  name: z.string(),
  settings: z
    .object({ limit: z.number() })
    .refine((settings) => settings.limit > 0, { message: 'limit' })
    .optional(),
  output: z.looseObject({}),
  children: z.array(z.union([z.object({ kind: z.literal('a') }), z.null()])),
});

describe('toSchemaRefusingUndeclaredKeys', () => {
  const strictSchema = toSchemaRefusingUndeclaredKeys(NODE_SCHEMA);

  it('refuses undeclared keys at every depth and keeps open objects open', () => {
    const result = z.safeParse(strictSchema, {
      name: 'Node',
      __typename: 'Node',
      settings: { limit: 1, label: 'extra' },
      output: { anyKey: 'kept' },
      children: [{ kind: 'a', id: 'extra' }, null],
    });

    expect(
      result.error?.issues.map(({ code, path }) => ({ code, path })),
    ).toEqual([
      { code: 'unrecognized_keys', path: ['settings'] },
      { code: 'unrecognized_keys', path: ['children', 0] },
      { code: 'unrecognized_keys', path: [] },
    ]);
  });

  it('keeps refinements and leaves the original schema as it was', () => {
    const value = {
      name: 'Node',
      settings: { limit: 0 },
      output: {},
      children: [],
    };

    expect(
      z.safeParse(strictSchema, value).error?.issues[0]?.message,
    ).toBe('limit');
    expect(NODE_SCHEMA.safeParse({ ...value, extra: true }).error?.issues).toEqual(
      z.safeParse(NODE_SCHEMA, value).error?.issues,
    );
  });
});
