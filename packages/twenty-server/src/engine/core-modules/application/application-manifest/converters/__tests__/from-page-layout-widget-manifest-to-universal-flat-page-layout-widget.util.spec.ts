import {
  buildDeviceConditionalEvaluationNode,
  printConditionalEvaluationNode,
} from 'twenty-shared/conditional-evaluation';
import { DEFAULT_WIDGET_SIZE } from 'twenty-shared/constants';
import { PageLayoutTabLayoutMode, WidgetType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { fromPageLayoutWidgetManifestToUniversalFlatPageLayoutWidget } from 'src/engine/core-modules/application/application-manifest/converters/from-page-layout-widget-manifest-to-universal-flat-page-layout-widget.util';

describe('fromPageLayoutWidgetManifestToUniversalFlatPageLayoutWidget', () => {
  const now = '2026-01-01T00:00:00.000Z';
  const applicationUniversalIdentifier = 'app-uuid-1';
  const pageLayoutTabUniversalIdentifier = 'tab-uuid-1';

  it('should convert a minimal page layout widget manifest', () => {
    const result = fromPageLayoutWidgetManifestToUniversalFlatPageLayoutWidget({
      pageLayoutWidgetManifest: {
        universalIdentifier: 'widget-uuid-1',
        title: 'My Widget',
        type: WidgetType.VIEW,
        position: {
          layoutMode: PageLayoutTabLayoutMode.GRID,
          row: 0,
          column: 0,
          rowSpan: DEFAULT_WIDGET_SIZE.default.h,
          columnSpan: DEFAULT_WIDGET_SIZE.default.w,
        },
        configuration: { configurationType: 'VIEW' },
      },
      pageLayoutTabUniversalIdentifier,
      applicationUniversalIdentifier,
      now,
      conditionalAvailabilityFields: undefined,
      existingApplicationState: undefined,
    });

    expect(result.universalIdentifier).toBe('widget-uuid-1');
    expect(result.applicationUniversalIdentifier).toBe(
      applicationUniversalIdentifier,
    );
    expect(result.pageLayoutTabUniversalIdentifier).toBe(
      pageLayoutTabUniversalIdentifier,
    );
    expect(result.title).toBe('My Widget');
    expect(result.type).toBe(WidgetType.VIEW);
    expect(result.objectMetadataUniversalIdentifier).toBeNull();
    expect(result.conditionalDisplay).toBeNull();
    expect(result.position).toEqual({
      layoutMode: PageLayoutTabLayoutMode.GRID,
      row: 0,
      column: 0,
      rowSpan: DEFAULT_WIDGET_SIZE.default.h,
      columnSpan: DEFAULT_WIDGET_SIZE.default.w,
    });
    expect(result.universalConfiguration).toEqual({
      configurationType: 'VIEW',
    });
  });

  it('should convert a fully specified page layout widget manifest', () => {
    const conditionalDisplay = { '===': [{ var: 'device' }, 'DESKTOP'] };

    const result = fromPageLayoutWidgetManifestToUniversalFlatPageLayoutWidget({
      pageLayoutWidgetManifest: {
        universalIdentifier: 'widget-uuid-2',
        title: 'Iframe Widget',
        type: WidgetType.IFRAME,
        position: {
          layoutMode: PageLayoutTabLayoutMode.GRID,
          row: 0,
          column: 0,
          rowSpan: DEFAULT_WIDGET_SIZE.default.h,
          columnSpan: DEFAULT_WIDGET_SIZE.default.w,
        },
        objectUniversalIdentifier: 'obj-uuid-1',
        conditionalAvailability: 'device == "MOBILE"',
        conditionalDisplay,
        configuration: {
          configurationType: 'IFRAME',
          url: 'https://example.com',
        },
      },
      pageLayoutTabUniversalIdentifier,
      applicationUniversalIdentifier,
      now,
      conditionalAvailabilityFields: undefined,
      existingApplicationState: undefined,
    });

    expect(result.title).toBe('Iframe Widget');
    expect(result.type).toBe('IFRAME');
    expect(result.objectMetadataUniversalIdentifier).toBe('obj-uuid-1');
    expect(result.conditionalAvailability).toEqual(
      buildDeviceConditionalEvaluationNode('MOBILE'),
    );
    expect(result.conditionalDisplay).toEqual(conditionalDisplay);
    expect(result.position).toEqual({
      layoutMode: PageLayoutTabLayoutMode.GRID,
      row: 0,
      column: 0,
      rowSpan: DEFAULT_WIDGET_SIZE.default.h,
      columnSpan: DEFAULT_WIDGET_SIZE.default.w,
    });
    expect(result.universalConfiguration).toEqual({
      configurationType: 'IFRAME',
      url: 'https://example.com',
    });
  });

  it('should use manifest position when provided', () => {
    const result = fromPageLayoutWidgetManifestToUniversalFlatPageLayoutWidget({
      pageLayoutWidgetManifest: {
        universalIdentifier: 'widget-uuid-3',
        title: 'Positioned Widget',
        type: WidgetType.GRAPH,
        position: {
          layoutMode: PageLayoutTabLayoutMode.GRID,
          row: 2,
          column: 6,
          rowSpan: 4,
          columnSpan: 6,
        },
        configuration: { configurationType: 'VIEW' },
      },
      pageLayoutTabUniversalIdentifier,
      applicationUniversalIdentifier,
      now,
      conditionalAvailabilityFields: undefined,
      existingApplicationState: undefined,
    });

    expect(result.position).toEqual({
      layoutMode: PageLayoutTabLayoutMode.GRID,
      row: 2,
      column: 6,
      rowSpan: 4,
      columnSpan: 6,
    });
  });

  it('should fill the conditional availability tree from the json-logic rule of the manifest', () => {
    const conditionalDisplay = {
      in: [{ var: 'selectedRecords.0.stage' }, ['WON', 'LOST']],
    };

    const result = fromPageLayoutWidgetManifestToUniversalFlatPageLayoutWidget({
      pageLayoutWidgetManifest: {
        universalIdentifier: 'widget-uuid-4',
        title: 'Rule Widget',
        type: WidgetType.GRAPH,
        position: {
          layoutMode: PageLayoutTabLayoutMode.GRID,
          row: 0,
          column: 0,
          rowSpan: 4,
          columnSpan: 6,
        },
        configuration: { configurationType: 'VIEW' },
        conditionalDisplay,
      },
      pageLayoutTabUniversalIdentifier,
      applicationUniversalIdentifier,
      now,
      conditionalAvailabilityFields: undefined,
      existingApplicationState: undefined,
    });

    expect(result.conditionalDisplay).toEqual(conditionalDisplay);
    expect(
      isDefined(result.conditionalAvailability)
        ? printConditionalEvaluationNode({
            node: result.conditionalAvailability,
          })
        : null,
    ).toBe(
      'everyEquals(selectedRecords, "stage", "WON") or everyEquals(selectedRecords, "stage", "LOST")',
    );
  });

  it('should leave the tree empty when the json-logic rule of the manifest has no tree equivalent', () => {
    const conditionalDisplay = {
      '<': [{ var: 'selectedRecords.0.amount' }, 5],
    };

    const result = fromPageLayoutWidgetManifestToUniversalFlatPageLayoutWidget({
      pageLayoutWidgetManifest: {
        universalIdentifier: 'widget-uuid-5',
        title: 'Rule Widget',
        type: WidgetType.GRAPH,
        position: {
          layoutMode: PageLayoutTabLayoutMode.GRID,
          row: 0,
          column: 0,
          rowSpan: 4,
          columnSpan: 6,
        },
        configuration: { configurationType: 'VIEW' },
        conditionalDisplay,
      },
      pageLayoutTabUniversalIdentifier,
      applicationUniversalIdentifier,
      now,
      conditionalAvailabilityFields: undefined,
      existingApplicationState: undefined,
    });

    expect(result.conditionalDisplay).toEqual(conditionalDisplay);
    expect(result.conditionalAvailability).toBeNull();
  });
});
