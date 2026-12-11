import {
  AggregateOperations,
  FieldMetadataType,
  WidgetType,
} from 'twenty-shared/types';

import { type AllFlatEntityOperationRecordByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { getIncompatiblePageLayoutFilterBindingsForUpdatedWidget } from 'src/engine/metadata-modules/metadata-side-effect/handlers/page-layout-widget/utils/get-incompatible-page-layout-filter-bindings-for-updated-widget.util';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { type UniversalFlatPageLayoutFilterBinding } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-filter-binding.type';
import { type UniversalFlatPageLayoutFilter } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-filter.type';
import { type UniversalFlatPageLayoutWidget } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-widget.type';
import { buildUniversalFlatPageLayoutTab } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-page-layout-tab.test-util';

const APPLICATION_ID = 'application';
const LAYOUT_ID = 'layout';
const TAB_ID = 'tab';
const OTHER_TAB_ID = 'other-tab';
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
  targetObjectMetadataUniversalIdentifier: null,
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

const NO_OPERATIONS = {
  flatEntityToCreate: {},
  flatEntityToUpdate: {},
  flatEntityToDelete: {},
};

const buildTab = ({
  universalIdentifier,
  pageLayoutUniversalIdentifier,
}: {
  universalIdentifier: string;
  pageLayoutUniversalIdentifier: string;
}) => ({
  ...buildUniversalFlatPageLayoutTab({
    universalIdentifier,
    pageLayoutUniversalIdentifier,
  }),
  widgetUniversalIdentifiers: [],
});

const findIncompatibleBindings = ({
  existingWidget = WIDGET,
  widgetChanges = { pageLayoutTabUniversalIdentifier: OTHER_TAB_ID },
  otherTabLayout = 'other-layout',
  fieldObject = OBJECT_ID,
  filter = FILTER,
  binding = BINDING,
  operations = {},
}: {
  existingWidget?: UniversalFlatPageLayoutWidget;
  widgetChanges?: Partial<UniversalFlatPageLayoutWidget>;
  otherTabLayout?: string;
  fieldObject?: string;
  filter?: UniversalFlatPageLayoutFilter;
  binding?: UniversalFlatPageLayoutFilterBinding;
  operations?: AllFlatEntityOperationRecordByMetadataName;
} = {}) =>
  getIncompatiblePageLayoutFilterBindingsForUpdatedWidget({
    updatedWidget: { ...existingWidget, ...widgetChanges },
    allFlatEntityOperationRecordByMetadataName: operations,
    relatedFlatEntityMaps: {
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
        byUniversalIdentifier: { [BINDING_ID]: binding },
      },
      flatPageLayoutFilterMaps: {
        byUniversalIdentifier: { [FILTER_ID]: filter },
      },
      flatPageLayoutTabMaps: {
        byUniversalIdentifier: {
          [TAB_ID]: buildTab({
            universalIdentifier: TAB_ID,
            pageLayoutUniversalIdentifier: LAYOUT_ID,
          }),
          [OTHER_TAB_ID]: buildTab({
            universalIdentifier: OTHER_TAB_ID,
            pageLayoutUniversalIdentifier: otherTabLayout,
          }),
        },
      },
      flatPageLayoutWidgetMaps: {
        byUniversalIdentifier: { [WIDGET_ID]: existingWidget },
      },
    },
  });

describe('getIncompatiblePageLayoutFilterBindingsForUpdatedWidget', () => {
  it('finds a binding when its widget moves to another layout', () => {
    expect(findIncompatibleBindings()).toEqual([BINDING]);
  });

  it('finds a binding when its widget moves through an authored tab override', () => {
    expect(
      findIncompatibleBindings({
        widgetChanges: {
          universalOverrides: {
            [APPLICATION_ID]: {
              pageLayoutTabUniversalIdentifier: OTHER_TAB_ID,
            },
          },
        },
      }),
    ).toEqual([BINDING]);
  });

  it('allows moving within the same layout', () => {
    expect(findIncompatibleBindings({ otherTabLayout: LAYOUT_ID })).toEqual([]);
  });

  it('finds a binding when its widget switches to an incompatible object', () => {
    expect(
      findIncompatibleBindings({
        widgetChanges: { objectMetadataUniversalIdentifier: 'other-object' },
      }),
    ).toEqual([BINDING]);
  });

  it('finds a binding when its widget stops being a chart or record table', () => {
    expect(
      findIncompatibleBindings({ widgetChanges: { type: WidgetType.IFRAME } }),
    ).toEqual([BINDING]);
  });

  it.each([
    { title: 'Renamed' },
    { universalOverrides: { [APPLICATION_ID]: { title: 'Renamed' } } },
  ])(
    'leaves an already incompatible binding alone for a title edit',
    (widgetChanges) => {
      expect(
        findIncompatibleBindings({
          widgetChanges,
          fieldObject: 'other-object',
        }),
      ).toEqual([]);
    },
  );

  it.each(['flatEntityToUpdate', 'flatEntityToDelete'] as const)(
    'leaves a binding in %s of the same migration to the builder',
    (operation) => {
      expect(
        findIncompatibleBindings({
          operations: {
            pageLayoutFilterBinding: {
              ...NO_OPERATIONS,
              [operation]: { [BINDING_ID]: BINDING },
            },
          },
        }),
      ).toEqual([]);
    },
  );

  it('skips deactivated bindings and filters', () => {
    expect(
      findIncompatibleBindings({ binding: { ...BINDING, isActive: false } }),
    ).toEqual([]);
    expect(
      findIncompatibleBindings({ filter: { ...FILTER, isActive: false } }),
    ).toEqual([]);
  });

  it('skips a widget deactivated in the same migration', () => {
    expect(
      findIncompatibleBindings({
        widgetChanges: {
          pageLayoutTabUniversalIdentifier: OTHER_TAB_ID,
          isActive: false,
        },
      }),
    ).toEqual([]);
  });

  it('finds an incompatible binding when the widget is reactivated directly', () => {
    expect(
      findIncompatibleBindings({
        existingWidget: { ...WIDGET, isActive: false },
        widgetChanges: { isActive: true },
        fieldObject: 'other-object',
      }),
    ).toEqual([BINDING]);
  });

  it('finds an incompatible binding when an authored override reactivates the widget', () => {
    expect(
      findIncompatibleBindings({
        existingWidget: {
          ...WIDGET,
          universalOverrides: { [APPLICATION_ID]: { isActive: false } },
        },
        widgetChanges: { universalOverrides: null },
        fieldObject: 'other-object',
      }),
    ).toEqual([BINDING]);
  });

  it('keeps a compatible binding when its widget is reactivated', () => {
    expect(
      findIncompatibleBindings({
        existingWidget: { ...WIDGET, isActive: false },
        widgetChanges: { isActive: true },
      }),
    ).toEqual([]);
  });

  describe('with related changes in the same migration', () => {
    const NEW_TAB_ID = 'new-tab';
    const moveToNewTabOn = (pageLayoutUniversalIdentifier: string) =>
      findIncompatibleBindings({
        widgetChanges: { pageLayoutTabUniversalIdentifier: NEW_TAB_ID },
        operations: {
          pageLayoutTab: {
            ...NO_OPERATIONS,
            flatEntityToCreate: {
              [NEW_TAB_ID]: buildTab({
                universalIdentifier: NEW_TAB_ID,
                pageLayoutUniversalIdentifier,
              }),
            },
          },
        },
      });

    it('reads the layout of a tab created with the widget move', () => {
      expect(moveToNewTabOn(LAYOUT_ID)).toEqual([]);
      expect(moveToNewTabOn('other-layout')).toEqual([BINDING]);
    });

    it('reads the layout a tab is moved to with the widget move', () => {
      expect(
        findIncompatibleBindings({
          otherTabLayout: LAYOUT_ID,
          operations: {
            pageLayoutTab: {
              ...NO_OPERATIONS,
              flatEntityToUpdate: {
                [OTHER_TAB_ID]: buildTab({
                  universalIdentifier: OTHER_TAB_ID,
                  pageLayoutUniversalIdentifier: 'other-layout',
                }),
              },
            },
          },
        }),
      ).toEqual([BINDING]);
    });

    it('skips a binding whose filter is deleted with the widget move', () => {
      expect(
        findIncompatibleBindings({
          operations: {
            pageLayoutFilter: {
              ...NO_OPERATIONS,
              flatEntityToDelete: { [FILTER_ID]: FILTER },
            },
          },
        }),
      ).toEqual([]);
    });
  });
});
