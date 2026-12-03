import {
  type FieldMetadataFormulaEvaluation,
  FieldMetadataType,
} from 'twenty-shared/types';

import { FieldMetadataExceptionCode } from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { validateFieldMetadataComputedOnReadNotIndexedCrossEntity } from 'src/engine/metadata-modules/flat-field-metadata/validators/utils/validate-field-metadata-computed-on-read-not-indexed-cross-entity.util';
import { getFlatIndexMetadataMock } from 'src/engine/metadata-modules/flat-index-metadata/__mocks__/get-flat-index-metadata.mock';
import { createEmptyOrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/constant/empty-orchestrator-actions-report.constant';
import { WORKSPACE_MIGRATION_ACTION_TYPE } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/constants/workspace-migration-action-type.constant';

const GADGET_OBJECT_UNIVERSAL_IDENTIFIER = 'gadget-object';
const TOTAL_FIELD_UNIVERSAL_IDENTIFIER = 'total-field';
const TOTAL_INDEX_UNIVERSAL_IDENTIFIER = 'total-index';

const TOTAL_INDEX = getFlatIndexMetadataMock({
  universalIdentifier: TOTAL_INDEX_UNIVERSAL_IDENTIFIER,
  objectMetadataId: GADGET_OBJECT_UNIVERSAL_IDENTIFIER,
  objectMetadataUniversalIdentifier: GADGET_OBJECT_UNIVERSAL_IDENTIFIER,
  applicationUniversalIdentifier: 'workspace-custom-application',
  name: 'IDX_TOTAL',
  universalFlatIndexFieldMetadatas: [
    {
      fieldMetadataUniversalIdentifier: TOTAL_FIELD_UNIVERSAL_IDENTIFIER,
      indexMetadataUniversalIdentifier: TOTAL_INDEX_UNIVERSAL_IDENTIFIER,
      order: 0,
      subFieldName: null,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ],
});

const buildIndexMaps = (isIndexed: boolean) => ({
  ...createEmptyFlatEntityMaps(),
  byUniversalIdentifier: isIndexed
    ? { [TOTAL_INDEX_UNIVERSAL_IDENTIFIER]: TOTAL_INDEX }
    : {},
});

const buildTotalField = ({
  evaluation,
  expression = 'price * 2',
}: {
  evaluation: FieldMetadataFormulaEvaluation | null;
  expression?: string;
}) =>
  getFlatFieldMetadataMock({
    universalIdentifier: TOTAL_FIELD_UNIVERSAL_IDENTIFIER,
    objectMetadataId: GADGET_OBJECT_UNIVERSAL_IDENTIFIER,
    objectMetadataUniversalIdentifier: GADGET_OBJECT_UNIVERSAL_IDENTIFIER,
    type: FieldMetadataType.NUMBER,
    name: 'total',
    formula: evaluation === null ? null : { expression, evaluation },
  });

const buildFieldMaps = (
  totalField: ReturnType<typeof getFlatFieldMetadataMock>,
) => ({
  ...createEmptyFlatEntityMaps(),
  byUniversalIdentifier: { [TOTAL_FIELD_UNIVERSAL_IDENTIFIER]: totalField },
});

// 'build' is an index the building application owns, 'workspace' one only the unnarrowed workspace maps hold
const validate = ({
  fromEvaluation,
  toEvaluation,
  indexLocation,
  isIndexDeletedInBuild = false,
  fromExpression,
  toExpression,
}: {
  fromEvaluation: FieldMetadataFormulaEvaluation | null;
  toEvaluation: FieldMetadataFormulaEvaluation;
  indexLocation: 'none' | 'build' | 'workspace';
  isIndexDeletedInBuild?: boolean;
  fromExpression?: string;
  toExpression?: string;
}) => {
  const toTotalField = buildTotalField({
    evaluation: toEvaluation,
    expression: toExpression,
  });
  const orchestratorActionsReport = createEmptyOrchestratorActionsReport();

  orchestratorActionsReport.fieldMetadata.update = [
    {
      type: WORKSPACE_MIGRATION_ACTION_TYPE.update,
      metadataName: 'fieldMetadata',
      universalIdentifier: TOTAL_FIELD_UNIVERSAL_IDENTIFIER,
      update: { formula: toTotalField.formula },
    },
  ];
  orchestratorActionsReport.index.delete = isIndexDeletedInBuild
    ? [
        {
          type: WORKSPACE_MIGRATION_ACTION_TYPE.delete,
          metadataName: 'index',
          universalIdentifier: TOTAL_INDEX_UNIVERSAL_IDENTIFIER,
          flatEntity: TOTAL_INDEX,
        },
      ]
    : [];

  return validateFieldMetadataComputedOnReadNotIndexedCrossEntity({
    fromFlatFieldMetadataMaps: buildFieldMaps(
      buildTotalField({
        evaluation: fromEvaluation,
        expression: fromExpression,
      }),
    ),
    workspaceFlatIndexMaps: buildIndexMaps(indexLocation !== 'none'),
    optimisticUniversalFlatMaps: {
      flatFieldMetadataMaps: buildFieldMaps(toTotalField),
      flatIndexMaps: buildIndexMaps(
        indexLocation === 'build' && !isIndexDeletedInBuild,
      ),
    },
    orchestratorActionsReport,
  }).fieldMetadata;
};

describe('validateFieldMetadataComputedOnReadNotIndexedCrossEntity', () => {
  it.each([['WRITE_TIME'], ['STORED'], [null]] as const)(
    'rejects computing an indexed field on read when it was %s',
    (fromEvaluation) => {
      const errors = validate({
        fromEvaluation,
        toEvaluation: 'QUERY_TIME',
        indexLocation: 'build',
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].errors).toEqual([
        expect.objectContaining({
          code: FieldMetadataExceptionCode.FIELD_MUTATION_NOT_ALLOWED,
        }),
      ]);
    },
  );

  it('rejects it when the index belongs to another application than the build', () => {
    expect(
      validate({
        fromEvaluation: 'WRITE_TIME',
        toEvaluation: 'QUERY_TIME',
        indexLocation: 'workspace',
      }),
    ).toHaveLength(1);
  });

  it('accepts computing a field on read once its index is gone', () => {
    expect(
      validate({
        fromEvaluation: 'WRITE_TIME',
        toEvaluation: 'QUERY_TIME',
        indexLocation: 'none',
      }),
    ).toEqual([]);
  });

  it('accepts deleting the index in the same migration', () => {
    expect(
      validate({
        fromEvaluation: 'WRITE_TIME',
        toEvaluation: 'QUERY_TIME',
        indexLocation: 'build',
        isIndexDeletedInBuild: true,
      }),
    ).toEqual([]);
  });

  it('accepts switching an indexed formula between written evaluations', () => {
    expect(
      validate({
        fromEvaluation: 'WRITE_TIME',
        toEvaluation: 'STORED',
        indexLocation: 'build',
      }),
    ).toEqual([]);
  });

  it('accepts editing a formula that was already computed on read', () => {
    expect(
      validate({
        fromEvaluation: 'QUERY_TIME',
        toEvaluation: 'QUERY_TIME',
        indexLocation: 'build',
        fromExpression: 'price * 2',
        toExpression: 'price * 3',
      }),
    ).toEqual([]);
  });
});
