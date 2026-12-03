import {
  AggregateOperations,
  FieldMetadataType,
  WidgetType,
} from 'twenty-shared/types';

import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { validatePageLayoutFilterBindingWidgetCrossEntity } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/validators/utils/validate-page-layout-filter-binding-widget-cross-entity.util';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { type UniversalFlatPageLayoutFilterBinding } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-filter-binding.type';
import { type UniversalFlatPageLayoutFilter } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-filter.type';
import { type UniversalFlatPageLayoutWidget } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-widget.type';
import { buildUniversalFlatPageLayoutTab } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-page-layout-tab.test-util';
import { type UniversalUpdatePageLayoutWidgetAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout-widget/types/workspace-migration-page-layout-widget-action.type';

const APPLICATION_ID = 'application';
const LAYOUT_ID = 'layout';
const TAB_ID = 'tab';
const FIELD_ID = 'date-field';
const OBJECT_ID = 'object';
const FILTER_ID = 'filter';
const WIDGET_ID = 'widget';
const BINDING_ID = 'binding';
const NOW = '2024-01-01T00:00:00.000Z';

const ACTIVE_METADATA = {
  applicationUniversalIdentifier: APPLICATION_ID,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
  isActive: true,
};

const WIDGET: UniversalFlatPageLayoutWidget = {
  ...ACTIVE_METADATA,
  universalIdentifier: WIDGET_ID,
  type: WidgetType.GRAPH,
  title: 'Widget',
  pageLayoutTabUniversalIdentifier: TAB_ID,
  objectMetadataUniversalIdentifier: OBJECT_ID,
  conditionalDisplay: null,
  conditionalAvailabilityExpression: null,
  conditionalAvailability: null,
  position: null,
  universalConfiguration: {
    configurationType: WidgetConfigurationType.AGGREGATE_CHART,
    aggregateOperation: AggregateOperations.COUNT,
    aggregateFieldMetadataUniversalIdentifier: FIELD_ID,
  },
  universalOverrides: null,
  isSystemSideEffect: false,
};

const FILTER: UniversalFlatPageLayoutFilter = {
  ...ACTIVE_METADATA,
  universalIdentifier: FILTER_ID,
  pageLayoutUniversalIdentifier: LAYOUT_ID,
  fieldMetadataUniversalIdentifier: null,
  type: 'DATE',
  label: 'Period',
  position: 0,
  defaultValue: null,
  icon: null,
  overrides: null,
};

const BINDING: UniversalFlatPageLayoutFilterBinding = {
  ...ACTIVE_METADATA,
  universalIdentifier: BINDING_ID,
  pageLayoutFilterUniversalIdentifier: FILTER_ID,
  pageLayoutWidgetUniversalIdentifier: WIDGET_ID,
  fieldMetadataUniversalIdentifier: FIELD_ID,
  relationTargetFieldMetadataUniversalIdentifier: null,
  subFieldName: null,
  overrides: null,
};

const validate = ({
  widgetChanges = {},
  update = { pageLayoutTabUniversalIdentifier: TAB_ID },
  diff,
  targetLayout = 'other-layout',
  fieldObject = OBJECT_ID,
  filter = FILTER,
  bindings = [BINDING],
}: {
  widgetChanges?: Partial<UniversalFlatPageLayoutWidget>;
  update?: UniversalUpdatePageLayoutWidgetAction['update'];
  diff?: UniversalUpdatePageLayoutWidgetAction['diff'];
  targetLayout?: string;
  fieldObject?: string;
  filter?: UniversalFlatPageLayoutFilter;
  bindings?: UniversalFlatPageLayoutFilterBinding[];
} = {}) =>
  validatePageLayoutFilterBindingWidgetCrossEntity({
    flatEntityMaps: {
      flatFieldMetadataMaps: {
        byUniversalIdentifier: {
          [FIELD_ID]: getFlatFieldMetadataMock({
            universalIdentifier: FIELD_ID,
            objectMetadataId: fieldObject,
            objectMetadataUniversalIdentifier: fieldObject,
            type: FieldMetadataType.DATE,
          }),
        },
      },
      flatPageLayoutFilterBindingMaps: {
        byUniversalIdentifier: Object.fromEntries(
          bindings.map((binding) => [binding.universalIdentifier, binding]),
        ),
      },
      flatPageLayoutFilterMaps: {
        byUniversalIdentifier: { [FILTER_ID]: filter },
      },
      flatPageLayoutTabMaps: {
        byUniversalIdentifier: {
          [TAB_ID]: {
            ...buildUniversalFlatPageLayoutTab({
              universalIdentifier: TAB_ID,
              pageLayoutUniversalIdentifier: targetLayout,
            }),
            widgetUniversalIdentifiers: [WIDGET_ID],
          },
        },
      },
      flatPageLayoutWidgetMaps: {
        byUniversalIdentifier: { [WIDGET_ID]: { ...WIDGET, ...widgetChanges } },
      },
    },
    updatedWidgets: [
      {
        type: 'update',
        metadataName: 'pageLayoutWidget',
        universalIdentifier: WIDGET_ID,
        update,
        diff,
        flatEntity: { ...WIDGET, ...widgetChanges },
      },
    ],
  });

describe('validatePageLayoutFilterBindingWidgetCrossEntity', () => {
  it('rejects moving a widget to another layout while its binding remains', () => {
    expect(validate()).toMatchObject([
      {
        type: 'update',
        metadataName: 'pageLayoutWidget',
        flatEntityMinimalInformation: { universalIdentifier: WIDGET_ID },
        errors: [{ code: 'INVALID_PAGE_LAYOUT_FILTER_BINDING_DATA' }],
      },
    ]);
  });

  it('avoids checking bindings for a widget title edit', () => {
    expect(validate({ update: { title: 'Renamed' } })).toEqual([]);
  });

  it('rejects moving a widget to another layout through its authored tab override', () => {
    const universalOverrides = {
      [APPLICATION_ID]: { pageLayoutTabUniversalIdentifier: TAB_ID },
    };

    expect(
      validate({
        widgetChanges: {
          pageLayoutTabUniversalIdentifier: 'original-tab',
          universalOverrides,
        },
        diff: {
          universalOverrides: { before: null, after: universalOverrides },
        },
        update: { universalOverrides },
      }),
    ).toHaveLength(1);
  });

  it('avoids checking bindings for an authored title edit', () => {
    const universalOverrides = { [APPLICATION_ID]: { title: 'Renamed' } };

    expect(
      validate({
        widgetChanges: { universalOverrides },
        diff: {
          universalOverrides: { before: null, after: universalOverrides },
        },
        update: { universalOverrides },
      }),
    ).toEqual([]);
  });

  it('allows moving within the same layout', () => {
    expect(validate({ targetLayout: LAYOUT_ID })).toEqual([]);
  });

  it('rejects switching the widget to an object the date field does not belong to', () => {
    const widgetChanges = { objectMetadataUniversalIdentifier: 'other-object' };

    expect(
      validate({
        widgetChanges,
        update: widgetChanges,
        targetLayout: LAYOUT_ID,
      }),
    ).toHaveLength(1);
  });

  it('allows switching the widget object together with a compatible final date field', () => {
    const widgetChanges = { objectMetadataUniversalIdentifier: 'other-object' };

    expect(
      validate({
        widgetChanges,
        update: widgetChanges,
        targetLayout: LAYOUT_ID,
        fieldObject: 'other-object',
      }),
    ).toEqual([]);
  });

  it('allows moving a widget when the binding was cleared', () => {
    expect(validate({ bindings: [] })).toEqual([]);
  });

  it('skips deactivated bindings and filters', () => {
    expect(validate({ bindings: [{ ...BINDING, isActive: false }] })).toEqual(
      [],
    );
    expect(validate({ filter: { ...FILTER, isActive: false } })).toEqual([]);
  });

  it('skips a widget deactivated in the same mutation', () => {
    expect(validate({ widgetChanges: { isActive: false } })).toEqual([]);
  });
});
