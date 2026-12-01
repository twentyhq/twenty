import { WidgetType } from 'twenty-shared/types';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { findFlatPageLayoutWidgetByViewId } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/find-flat-page-layout-widget-by-view-id.util';
import { fromPageLayoutWidgetConfigurationToUniversalConfiguration } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/from-page-layout-widget-configuration-to-universal-configuration.util';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';

const WORKSPACE_ID = '20202020-0000-4000-8000-000000000001';
const STANDARD_APPLICATION_ID = '20202020-0000-4000-8000-000000000002';
const STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER =
  '20202020-0000-4000-8000-000000000003';
const WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER =
  '20202020-0000-4000-8000-000000000004';
const PAGE_LAYOUT_TAB_ID = '20202020-0000-4000-8000-000000000005';
const OBJECT_METADATA_ID = '20202020-0000-4000-8000-000000000006';
const FIELD_METADATA_ID = '20202020-0000-4000-8000-000000000007';
const VIEW_ID = '20202020-0000-4000-8000-000000000008';
const OTHER_VIEW_ID = '20202020-0000-4000-8000-000000000009';
const RECORD_TABLE_WIDGET_ID = '20202020-0000-4000-8000-00000000000a';
const FIELD_WIDGET_ID = '20202020-0000-4000-8000-00000000000b';
const OTHER_VIEW_WIDGET_ID = '20202020-0000-4000-8000-00000000000c';
const FIELDS_WIDGET_ID = '20202020-0000-4000-8000-00000000000d';
const NOW = '2026-11-01T00:00:00.000Z';

type WidgetStateProperties = Partial<
  Pick<FlatPageLayoutWidget, 'isActive' | 'overrides' | 'deletedAt'>
>;

const buildFlatWidget = ({
  id,
  type,
  configuration,
  isActive = true,
  overrides = null,
  deletedAt = null,
}: Pick<FlatPageLayoutWidget, 'id' | 'type' | 'configuration'> &
  WidgetStateProperties): FlatPageLayoutWidget => ({
  id,
  universalIdentifier: id,
  workspaceId: WORKSPACE_ID,
  applicationId: STANDARD_APPLICATION_ID,
  applicationUniversalIdentifier: STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
  pageLayoutTabId: PAGE_LAYOUT_TAB_ID,
  pageLayoutTabUniversalIdentifier: PAGE_LAYOUT_TAB_ID,
  title: 'Related records',
  type,
  objectMetadataId: OBJECT_METADATA_ID,
  objectMetadataUniversalIdentifier: OBJECT_METADATA_ID,
  position: null,
  configuration,
  universalConfiguration:
    fromPageLayoutWidgetConfigurationToUniversalConfiguration({
      configuration,
      fieldMetadataUniversalIdentifierById: {
        [FIELD_METADATA_ID]: FIELD_METADATA_ID,
      },
      viewUniversalIdentifierById: {
        [VIEW_ID]: VIEW_ID,
        [OTHER_VIEW_ID]: OTHER_VIEW_ID,
      },
    }),
  conditionalDisplay: null,
  conditionalAvailabilityExpression: null,
  conditionalAvailability: null,
  isActive,
  isSystemSideEffect: false,
  overrides,
  universalOverrides: null,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt,
});

const buildRecordTableWidget = (properties: WidgetStateProperties = {}) =>
  buildFlatWidget({
    id: RECORD_TABLE_WIDGET_ID,
    type: WidgetType.RECORD_TABLE,
    configuration: {
      configurationType: WidgetConfigurationType.RECORD_TABLE,
      viewId: VIEW_ID,
    },
    ...properties,
  });

const fieldWidget = buildFlatWidget({
  id: FIELD_WIDGET_ID,
  type: WidgetType.FIELD,
  configuration: {
    configurationType: WidgetConfigurationType.FIELD,
    fieldMetadataId: FIELD_METADATA_ID,
    fieldDisplayMode: FieldDisplayMode.TABLE,
    viewId: VIEW_ID,
  },
});

const otherViewWidget = buildFlatWidget({
  id: OTHER_VIEW_WIDGET_ID,
  type: WidgetType.RECORD_TABLE,
  configuration: {
    configurationType: WidgetConfigurationType.RECORD_TABLE,
    viewId: OTHER_VIEW_ID,
  },
});

const fieldsWidget = buildFlatWidget({
  id: FIELDS_WIDGET_ID,
  type: WidgetType.FIELDS,
  configuration: {
    configurationType: WidgetConfigurationType.FIELDS,
    viewId: VIEW_ID,
    newFieldDefaultVisibility: true,
  },
});

const findByViewId = (flatWidgets: FlatPageLayoutWidget[]) =>
  findFlatPageLayoutWidgetByViewId({
    flatPageLayoutWidgetMaps: flatWidgets.reduce<
      FlatEntityMaps<FlatPageLayoutWidget>
    >(
      (flatEntityMaps, flatEntity) =>
        addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
      createEmptyFlatEntityMaps(),
    ),
    viewId: VIEW_ID,
  });

describe('findFlatPageLayoutWidgetByViewId', () => {
  it('finds the record table widget whose configuration points at the view', () => {
    const recordTableWidget = buildRecordTableWidget();

    expect(findByViewId([otherViewWidget, recordTableWidget])).toBe(
      recordTableWidget,
    );
  });

  it('finds the field widget whose configuration points at the view', () => {
    expect(findByViewId([otherViewWidget, fieldWidget])).toBe(fieldWidget);
  });

  it.each<{ title: string; properties: WidgetStateProperties }>([
    { title: 'is deleted', properties: { deletedAt: NOW } },
    {
      title: 'is deactivated through an isActive override',
      properties: {
        overrides: {
          [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
            isActive: false,
          },
        },
      },
    },
    { title: 'is inactive', properties: { isActive: false } },
  ])('skips a widget pointing at the view that $title', ({ properties }) => {
    expect(findByViewId([buildRecordTableWidget(properties)])).toBeUndefined();
  });

  it('finds an inactive widget that an override reactivates', () => {
    const reactivatedWidget = buildRecordTableWidget({
      isActive: false,
      overrides: {
        [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
          isActive: true,
        },
      },
    });

    expect(findByViewId([reactivatedWidget])).toBe(reactivatedWidget);
  });

  it('ignores a fields widget whose configuration points at the view', () => {
    expect(findByViewId([fieldsWidget])).toBeUndefined();
  });

  it('returns undefined when no widget points at the view', () => {
    expect(findByViewId([otherViewWidget])).toBeUndefined();
  });

  it('returns undefined when there are no widgets', () => {
    expect(findByViewId([])).toBeUndefined();
  });
});
