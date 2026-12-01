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

  it('keeps isVisible on fields and strips the read-only label and position', () => {
    const result = updatePageLayoutWidgetViewInputSchema.safeParse({
      widgetId: WIDGET_ID,
      fields: [
        { fieldName: 'name', label: 'Name', position: 0, isVisible: true },
        {
          fieldName: 'employees',
          label: 'Employees',
          position: 1,
          isVisible: false,
          size: 120,
        },
      ],
    });

    expect(result.success).toBe(true);
    expect(result.data?.fields).toEqual([
      { fieldName: 'name', isVisible: true },
      { fieldName: 'employees', isVisible: false, size: 120 },
    ]);
  });

  it('accepts a field read back with size 0', () => {
    const result = updatePageLayoutWidgetViewInputSchema.safeParse({
      widgetId: WIDGET_ID,
      fields: [{ fieldName: 'name', isVisible: true, size: 0 }],
    });

    expect(result.success).toBe(true);
    expect(result.data?.fields).toEqual([
      { fieldName: 'name', isVisible: true, size: 0 },
    ]);
  });
});
