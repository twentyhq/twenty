import {
  AggregateOperations,
  FieldMetadataType,
  RelationType,
  WidgetType,
} from 'twenty-shared/types';

import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { validatePageLayoutFilterBindingTarget } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/validators/utils/validate-page-layout-filter-binding-target.util';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { type UniversalFlatPageLayoutFilter } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-filter.type';
import { type UniversalFlatPageLayoutWidget } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-widget.type';
import { buildUniversalFlatPageLayoutTab } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-page-layout-tab.test-util';

const activeMetadata = {
  applicationUniversalIdentifier: 'application',
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
  deletedAt: null,
  isActive: true,
};

const filter: UniversalFlatPageLayoutFilter = {
  ...activeMetadata,
  universalIdentifier: 'filter',
  pageLayoutUniversalIdentifier: 'layout',
  fieldMetadataUniversalIdentifier: null,
  targetObjectMetadataUniversalIdentifier: null,
  type: 'DATE',
  label: 'Reporting period',
  position: 0,
  defaultValue: null,
  icon: null,
  overrides: null,
};

const widget: UniversalFlatPageLayoutWidget = {
  ...activeMetadata,
  universalIdentifier: 'widget',
  pageLayoutTabUniversalIdentifier: 'tab',
  objectMetadataUniversalIdentifier: 'task',
  type: WidgetType.GRAPH,
  title: 'Tasks',
  position: null,
  conditionalDisplay: null,
  conditionalAvailabilityExpression: null,
  conditionalAvailability: null,
  universalConfiguration: {
    configurationType: WidgetConfigurationType.AGGREGATE_CHART,
    aggregateOperation: AggregateOperations.COUNT,
    aggregateFieldMetadataUniversalIdentifier: 'dueDate',
  },
  universalOverrides: null,
  isSystemSideEffect: false,
};

const flatFieldMetadataMaps = {
  byUniversalIdentifier: {
    dueDate: getFlatFieldMetadataMock({
      universalIdentifier: 'dueDate',
      objectMetadataId: 'task',
      objectMetadataUniversalIdentifier: 'task',
      type: FieldMetadataType.DATE,
    }),
    opportunity: getFlatFieldMetadataMock({
      universalIdentifier: 'opportunity',
      objectMetadataId: 'task',
      objectMetadataUniversalIdentifier: 'task',
      type: FieldMetadataType.RELATION,
      relationTargetObjectMetadataUniversalIdentifier: 'opportunity',
      universalSettings: {
        relationType: RelationType.MANY_TO_ONE,
        joinColumnName: 'opportunityId',
      },
    }),
    closeDate: getFlatFieldMetadataMock({
      universalIdentifier: 'closeDate',
      objectMetadataId: 'opportunity',
      objectMetadataUniversalIdentifier: 'opportunity',
      type: FieldMetadataType.DATE_TIME,
    }),
    amount: getFlatFieldMetadataMock({
      universalIdentifier: 'amount',
      objectMetadataId: 'opportunity',
      objectMetadataUniversalIdentifier: 'opportunity',
      type: FieldMetadataType.CURRENCY,
    }),
  },
};

const validate = ({
  fieldMetadataUniversalIdentifier = 'dueDate',
  relationTargetFieldMetadataUniversalIdentifier = null,
  subFieldName = null,
  shouldIgnoreUnavailableTargets = false,
  pageLayoutFilter = filter,
}: Partial<
  Parameters<typeof validatePageLayoutFilterBindingTarget>[0]['binding']
> &
  Pick<
    Parameters<typeof validatePageLayoutFilterBindingTarget>[0],
    'shouldIgnoreUnavailableTargets'
  > & { pageLayoutFilter?: UniversalFlatPageLayoutFilter } = {}) =>
  validatePageLayoutFilterBindingTarget({
    binding: {
      pageLayoutFilterUniversalIdentifier: 'filter',
      pageLayoutWidgetUniversalIdentifier: 'widget',
      fieldMetadataUniversalIdentifier,
      relationTargetFieldMetadataUniversalIdentifier,
      subFieldName,
    },
    flatEntityMaps: {
      flatFieldMetadataMaps,
      flatPageLayoutFilterMaps: {
        byUniversalIdentifier: { filter: pageLayoutFilter },
      },
      flatPageLayoutWidgetMaps: { byUniversalIdentifier: { widget } },
      flatPageLayoutTabMaps: {
        byUniversalIdentifier: {
          tab: {
            ...buildUniversalFlatPageLayoutTab({
              universalIdentifier: 'tab',
              pageLayoutUniversalIdentifier: 'layout',
            }),
            widgetUniversalIdentifiers: ['widget'],
          },
        },
      },
    },
    shouldIgnoreUnavailableTargets,
  });

describe('validatePageLayoutFilterBindingTarget', () => {
  it('supports a direct date field without a path', () => {
    expect(validate()).toBeUndefined();
  });

  it('supports a date field on the related object', () => {
    expect(
      validate({
        fieldMetadataUniversalIdentifier: 'opportunity',
        relationTargetFieldMetadataUniversalIdentifier: 'closeDate',
      }),
    ).toBeUndefined();
  });

  it('rejects a target field outside the relation target object', () => {
    expect(
      validate({
        fieldMetadataUniversalIdentifier: 'opportunity',
        relationTargetFieldMetadataUniversalIdentifier: 'dueDate',
      })?.message,
    ).toBe('Choose an active field on the related record.');
  });

  it('skips a related field deleted from the optimistic metadata when requested', () => {
    expect(
      validate({
        fieldMetadataUniversalIdentifier: 'opportunity',
        relationTargetFieldMetadataUniversalIdentifier: 'removed-field',
        shouldIgnoreUnavailableTargets: true,
      }),
    ).toBeUndefined();
  });

  it('rejects a subfield on a direct date field', () => {
    expect(validate({ subFieldName: 'unknown' })?.message).toBe(
      'Choose a valid part of the field.',
    );
  });

  it('checks the type of the chosen subfield on a related field', () => {
    expect(
      validate({
        fieldMetadataUniversalIdentifier: 'opportunity',
        relationTargetFieldMetadataUniversalIdentifier: 'amount',
        subFieldName: 'currencyCode',
      })?.message,
    ).toBe('Choose a date or date-time field.');
  });

  describe('relation filters', () => {
    const buildRelationFilter = (
      targetObjectMetadataUniversalIdentifier: string | null,
    ): UniversalFlatPageLayoutFilter => ({
      ...filter,
      type: 'RELATION',
      targetObjectMetadataUniversalIdentifier,
    });

    it('supports a many-to-one relation to the filter object', () => {
      expect(
        validate({
          fieldMetadataUniversalIdentifier: 'opportunity',
          pageLayoutFilter: buildRelationFilter('opportunity'),
        }),
      ).toBeUndefined();
    });

    it('rejects a relation to another object', () => {
      expect(
        validate({
          fieldMetadataUniversalIdentifier: 'opportunity',
          pageLayoutFilter: buildRelationFilter('company'),
        })?.message,
      ).toBe("Choose a relation field pointing to the filter's object.");
    });

    it('leaves a missing filter object to the filter validator', () => {
      expect(
        validate({
          fieldMetadataUniversalIdentifier: 'opportunity',
          pageLayoutFilter: buildRelationFilter(null),
        }),
      ).toBeUndefined();
    });

    it('rejects a field that is not a relation', () => {
      expect(
        validate({ pageLayoutFilter: buildRelationFilter('opportunity') })
          ?.message,
      ).toBe('Choose a many-to-one relation field.');
    });
  });

  it('rejects a text subfield on a text filter', () => {
    expect(
      validate({
        fieldMetadataUniversalIdentifier: 'opportunity',
        relationTargetFieldMetadataUniversalIdentifier: 'amount',
        subFieldName: 'currencyCode',
        pageLayoutFilter: { ...filter, type: 'TEXT' },
      })?.message,
    ).toBe('Choose the whole field, not one of its parts.');
  });
});
