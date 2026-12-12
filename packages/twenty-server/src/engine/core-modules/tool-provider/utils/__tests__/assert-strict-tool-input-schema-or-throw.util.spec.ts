import { z } from 'zod';

import { assertStrictToolInputSchemaOrThrow } from 'src/engine/core-modules/tool-provider/utils/assert-strict-tool-input-schema-or-throw.util';

describe('assertStrictToolInputSchemaOrThrow', () => {
  it('accepts a strict object schema', () => {
    expect(() =>
      assertStrictToolInputSchemaOrThrow({
        toolName: 'list_views',
        inputSchema: z.strictObject({ objectName: z.string() }),
      }),
    ).not.toThrow();
  });

  it('accepts a schema that chose its own catchall', () => {
    expect(() =>
      assertStrictToolInputSchemaOrThrow({
        toolName: 'http_request',
        inputSchema: z.object({ url: z.string() }).catchall(z.string()),
      }),
    ).not.toThrow();
  });

  it('accepts a discriminated union whose variants are all strict', () => {
    expect(() =>
      assertStrictToolInputSchemaOrThrow({
        toolName: 'create_navigation_menu_item',
        inputSchema: z.discriminatedUnion('type', [
          z.strictObject({ type: z.literal('LINK'), link: z.string() }),
          z.strictObject({ type: z.literal('VIEW'), viewId: z.string() }),
        ]),
      }),
    ).not.toThrow();
  });

  it('refuses a plain object schema', () => {
    expect(() =>
      assertStrictToolInputSchemaOrThrow({
        toolName: 'list_views',
        inputSchema: z.object({ objectName: z.string() }),
      }),
    ).toThrow(
      'Tool "list_views" must declare its inputSchema with z.strictObject',
    );
  });

  it('refuses a discriminated union with one plain variant', () => {
    expect(() =>
      assertStrictToolInputSchemaOrThrow({
        toolName: 'create_navigation_menu_item',
        inputSchema: z.discriminatedUnion('type', [
          z.strictObject({ type: z.literal('LINK'), link: z.string() }),
          z.object({ type: z.literal('VIEW'), viewId: z.string() }),
        ]),
      }),
    ).toThrow('must declare its inputSchema with z.strictObject');
  });
});
