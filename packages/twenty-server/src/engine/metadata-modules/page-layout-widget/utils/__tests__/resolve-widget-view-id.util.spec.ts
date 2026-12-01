import { AggregateOperations } from 'twenty-shared/types';

import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { resolveWidgetViewId } from 'src/engine/metadata-modules/page-layout-widget/utils/resolve-widget-view-id.util';

const VIEW_ID = '20202020-0000-4000-8000-000000000001';
const FIELD_METADATA_ID = '20202020-0000-4000-8000-000000000002';

const buildFlatWidget = (
  configuration: FlatPageLayoutWidget['configuration'],
): Pick<FlatPageLayoutWidget, 'configuration'> => ({ configuration });

describe('resolveWidgetViewId', () => {
  it('should resolve a record table widget with a view to its view', () => {
    expect(
      resolveWidgetViewId(
        buildFlatWidget({
          configurationType: WidgetConfigurationType.RECORD_TABLE,
          viewId: VIEW_ID,
        }),
      ),
    ).toEqual({ status: 'VIEW_BACKED', viewId: VIEW_ID });
  });

  it('should report a record table widget without a view as having no view', () => {
    expect(
      resolveWidgetViewId(
        buildFlatWidget({
          configurationType: WidgetConfigurationType.RECORD_TABLE,
        }),
      ),
    ).toEqual({ status: 'NO_VIEW' });
  });

  it('should report a record table widget with a null view as having no view', () => {
    expect(
      resolveWidgetViewId(
        buildFlatWidget({
          configurationType: WidgetConfigurationType.RECORD_TABLE,
          viewId: null,
        }),
      ),
    ).toEqual({ status: 'NO_VIEW' });
  });

  it('should treat a record table widget with an empty view id as having no view', () => {
    expect(
      resolveWidgetViewId(
        buildFlatWidget({
          configurationType: WidgetConfigurationType.RECORD_TABLE,
          viewId: '',
        }),
      ),
    ).toEqual({ status: 'NO_VIEW' });
  });

  it('should resolve a field widget in table mode with a view to its view', () => {
    expect(
      resolveWidgetViewId(
        buildFlatWidget({
          configurationType: WidgetConfigurationType.FIELD,
          fieldMetadataId: FIELD_METADATA_ID,
          fieldDisplayMode: FieldDisplayMode.TABLE,
          viewId: VIEW_ID,
        }),
      ),
    ).toEqual({ status: 'VIEW_BACKED', viewId: VIEW_ID });
  });

  it('should report a field widget in table mode without a view as having no view', () => {
    expect(
      resolveWidgetViewId(
        buildFlatWidget({
          configurationType: WidgetConfigurationType.FIELD,
          fieldMetadataId: FIELD_METADATA_ID,
          fieldDisplayMode: FieldDisplayMode.TABLE,
        }),
      ),
    ).toEqual({ status: 'NO_VIEW' });
  });

  it('should report a field widget in card mode as inline and keep its stored view', () => {
    expect(
      resolveWidgetViewId(
        buildFlatWidget({
          configurationType: WidgetConfigurationType.FIELD,
          fieldMetadataId: FIELD_METADATA_ID,
          fieldDisplayMode: FieldDisplayMode.CARD,
          viewId: VIEW_ID,
        }),
      ),
    ).toEqual({
      status: 'INLINE_FIELD',
      fieldDisplayMode: FieldDisplayMode.CARD,
      storedViewId: VIEW_ID,
    });
  });

  it('should report a field widget in field mode without a view as inline with no stored view', () => {
    expect(
      resolveWidgetViewId(
        buildFlatWidget({
          configurationType: WidgetConfigurationType.FIELD,
          fieldMetadataId: FIELD_METADATA_ID,
          fieldDisplayMode: FieldDisplayMode.FIELD,
        }),
      ),
    ).toEqual({
      status: 'INLINE_FIELD',
      fieldDisplayMode: FieldDisplayMode.FIELD,
      storedViewId: undefined,
    });
  });

  it('should report a chart widget as not a view widget', () => {
    expect(
      resolveWidgetViewId(
        buildFlatWidget({
          configurationType: WidgetConfigurationType.AGGREGATE_CHART,
          aggregateFieldMetadataId: FIELD_METADATA_ID,
          aggregateOperation: AggregateOperations.SUM,
        }),
      ),
    ).toEqual({ status: 'NOT_VIEW_WIDGET' });
  });

  it('should report a fields widget as not a view widget even when it carries a view', () => {
    expect(
      resolveWidgetViewId(
        buildFlatWidget({
          configurationType: WidgetConfigurationType.FIELDS,
          viewId: VIEW_ID,
          newFieldDefaultVisibility: true,
        }),
      ),
    ).toEqual({ status: 'NOT_VIEW_WIDGET' });
  });
});
