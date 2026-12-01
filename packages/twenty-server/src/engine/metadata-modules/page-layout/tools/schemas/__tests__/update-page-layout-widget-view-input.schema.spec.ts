import { updatePageLayoutWidgetViewInputSchema } from 'src/engine/metadata-modules/page-layout/tools/schemas/update-page-layout-widget-view-input.schema';

const WIDGET_ID = '20202020-0000-4000-8000-000000000023';

describe('updatePageLayoutWidgetViewInputSchema', () => {
  it('rejects an unknown top-level key and names it in the issue', () => {
    const result = updatePageLayoutWidgetViewInputSchema.safeParse({
      widgetId: WIDGET_ID,
      type: 'LIST',
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([
      expect.objectContaining({ code: 'unrecognized_keys', keys: ['type'] }),
    ]);
  });
});
