import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { getFieldsWidgetViewId } from 'src/engine/metadata-modules/page-layout/utils/get-fields-widget-view-id.util';

describe('getFieldsWidgetViewId', () => {
  it('returns the view id of a Fields widget', () => {
    expect(
      getFieldsWidgetViewId({
        configuration: {
          configurationType: WidgetConfigurationType.FIELDS,
          viewId: '20202020-0000-4000-8000-000000000001',
          newFieldDefaultVisibility: true,
        },
      }),
    ).toBe('20202020-0000-4000-8000-000000000001');
  });

  it('returns undefined for a Fields widget without a view', () => {
    expect(
      getFieldsWidgetViewId({
        configuration: {
          configurationType: WidgetConfigurationType.FIELDS,
          viewId: null,
          newFieldDefaultVisibility: true,
        },
      }),
    ).toBeUndefined();
  });

  it('returns undefined for another widget type', () => {
    expect(
      getFieldsWidgetViewId({
        configuration: {
          configurationType: WidgetConfigurationType.IFRAME,
          url: 'https://example.com',
        },
      }),
    ).toBeUndefined();
  });
});
