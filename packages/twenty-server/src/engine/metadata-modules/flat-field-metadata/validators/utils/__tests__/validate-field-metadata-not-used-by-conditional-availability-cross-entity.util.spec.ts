import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { type ExpressionFieldNode } from 'twenty-shared/expression';
import { isDefined } from 'twenty-shared/utils';

import { FieldMetadataExceptionCode } from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import { validateFieldMetadataNotUsedByConditionalAvailabilityCrossEntity } from 'src/engine/metadata-modules/flat-field-metadata/validators/utils/validate-field-metadata-not-used-by-conditional-availability-cross-entity.util';

const COMPANY_OBJECT_UNIVERSAL_IDENTIFIER = 'company-object';
const TIER_FIELD_UNIVERSAL_IDENTIFIER = 'tier-field';
const OTHER_FIELD_UNIVERSAL_IDENTIFIER = 'other-field';
const STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER = 'standard-application';
const WORKSPACE_APPLICATION_UNIVERSAL_IDENTIFIER = 'workspace-application';

const buildRule = (
  fieldNode: Omit<ExpressionFieldNode, 'type'>,
): ConditionalEvaluationNode => ({
  type: 'GROUP',
  logicalOperator: 'AND',
  children: [
    {
      type: 'COMPARISON',
      operator: 'EQUAL',
      left: { type: 'FIELD', record: 'currentRecord', ...fieldNode },
      right: { type: 'LITERAL', value: 'ENTERPRISE' },
    },
  ],
});

const TIER_RULE = buildRule({
  fieldUniversalIdentifier: TIER_FIELD_UNIVERSAL_IDENTIFIER,
});

const buildTierField = ({
  isActive = true,
  overrides = null,
}: {
  isActive?: boolean;
  overrides?: Record<string, { isActive: boolean }> | null;
}) => ({
  byUniversalIdentifier: {
    [TIER_FIELD_UNIVERSAL_IDENTIFIER]: {
      name: 'tier',
      objectMetadataUniversalIdentifier: COMPANY_OBJECT_UNIVERSAL_IDENTIFIER,
      isActive,
      overrides,
      applicationUniversalIdentifier: STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
    },
  },
});

const validate = ({
  conditionalAvailability = TIER_RULE,
  widgetUniversalOverrides = null,
  isWidgetActive = true,
  deletedFieldUniversalIdentifiers = [TIER_FIELD_UNIVERSAL_IDENTIFIER],
  updatedTierField,
  deletedObjectUniversalIdentifiers = [],
}: {
  conditionalAvailability?: ConditionalEvaluationNode | null;
  widgetUniversalOverrides?: Record<
    string,
    { conditionalAvailability: ConditionalEvaluationNode }
  > | null;
  isWidgetActive?: boolean;
  deletedFieldUniversalIdentifiers?: string[];
  updatedTierField?: Parameters<typeof buildTierField>[0];
  deletedObjectUniversalIdentifiers?: string[];
}) =>
  validateFieldMetadataNotUsedByConditionalAvailabilityCrossEntity({
    fromFlatFieldMetadataMaps: buildTierField({}),
    optimisticUniversalFlatMaps: {
      flatFieldMetadataMaps: buildTierField(updatedTierField ?? {}),
      flatPageLayoutWidgetMaps: {
        byUniversalIdentifier: {
          'timeline-widget': {
            title: 'Timeline',
            isActive: isWidgetActive,
            conditionalAvailability,
            universalOverrides: widgetUniversalOverrides,
            applicationUniversalIdentifier:
              STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
          },
        },
      },
    },
    orchestratorActionsReport: {
      fieldMetadata: {
        delete: deletedFieldUniversalIdentifiers.map((universalIdentifier) => ({
          universalIdentifier,
        })),
        update: isDefined(updatedTierField)
          ? [{ universalIdentifier: TIER_FIELD_UNIVERSAL_IDENTIFIER }]
          : [],
      },
      objectMetadata: {
        delete: deletedObjectUniversalIdentifiers.map(
          (universalIdentifier) => ({ universalIdentifier }),
        ),
      },
    },
  }).fieldMetadata;

describe('validateFieldMetadataNotUsedByConditionalAvailabilityCrossEntity', () => {
  it('accepts deleting a field no visibility restriction uses', () => {
    expect(validate({ conditionalAvailability: null })).toEqual([]);
  });

  it.each([
    ['read on the record', TIER_RULE],
    [
      'used as the relation of a relation read',
      buildRule({
        fieldUniversalIdentifier: OTHER_FIELD_UNIVERSAL_IDENTIFIER,
        relationFieldUniversalIdentifier: TIER_FIELD_UNIVERSAL_IDENTIFIER,
      }),
    ],
    [
      'read through a relation',
      buildRule({
        fieldUniversalIdentifier: TIER_FIELD_UNIVERSAL_IDENTIFIER,
        relationFieldUniversalIdentifier: OTHER_FIELD_UNIVERSAL_IDENTIFIER,
      }),
    ],
  ])(
    'rejects deleting a field a visibility restriction uses when %s',
    (_, conditionalAvailability) => {
      expect(validate({ conditionalAvailability })).toEqual([
        expect.objectContaining({
          type: 'delete',
          errors: [
            expect.objectContaining({
              code: FieldMetadataExceptionCode.FIELD_MUTATION_NOT_ALLOWED,
              value: ['Timeline'],
            }),
          ],
        }),
      ]);
    },
  );

  it('rejects deleting a field the workspace visibility restriction of a standard widget uses', () => {
    expect(
      validate({
        conditionalAvailability: null,
        widgetUniversalOverrides: {
          [WORKSPACE_APPLICATION_UNIVERSAL_IDENTIFIER]: {
            conditionalAvailability: TIER_RULE,
          },
        },
      }),
    ).toHaveLength(1);
  });

  it.each([
    ['its column', { isActive: false }],
    [
      'a workspace override',
      {
        overrides: {
          [WORKSPACE_APPLICATION_UNIVERSAL_IDENTIFIER]: { isActive: false },
        },
      },
    ],
  ])(
    'rejects deactivating a field a visibility restriction uses through %s',
    (_, updatedTierField) => {
      expect(
        validate({ deletedFieldUniversalIdentifiers: [], updatedTierField }),
      ).toEqual([expect.objectContaining({ type: 'update' })]);
    },
  );

  it('accepts an update that keeps the field active', () => {
    expect(
      validate({
        deletedFieldUniversalIdentifiers: [],
        updatedTierField: { isActive: true },
      }),
    ).toEqual([]);
  });

  it('accepts the deletion when the widget is inactive', () => {
    expect(validate({ isWidgetActive: false })).toEqual([]);
  });

  it('accepts the deletion when the field object is deleted in the same migration', () => {
    expect(
      validate({
        deletedObjectUniversalIdentifiers: [
          COMPANY_OBJECT_UNIVERSAL_IDENTIFIER,
        ],
      }),
    ).toEqual([]);
  });
});
