import { type FieldMetadataFormulaEvaluation } from 'twenty-shared/types';

import { FieldMetadataExceptionCode } from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { validateFieldMetadataComputedOnReadNotIndexedCrossEntity } from 'src/engine/metadata-modules/flat-field-metadata/validators/utils/validate-field-metadata-computed-on-read-not-indexed-cross-entity.util';

const TOTAL_FIELD_UNIVERSAL_IDENTIFIER = 'total-field';
const TOTAL_INDEX_UNIVERSAL_IDENTIFIER = 'total-index';

const buildTotalField = (
  evaluation: FieldMetadataFormulaEvaluation | null,
) => ({
  universalIdentifier: TOTAL_FIELD_UNIVERSAL_IDENTIFIER,
  name: 'total',
  objectMetadataUniversalIdentifier: 'gadget-object',
  formula: evaluation === null ? null : { expression: 'price * 2', evaluation },
});

const validate = ({
  fromEvaluation,
  toEvaluation,
  isIndexed,
}: {
  fromEvaluation: FieldMetadataFormulaEvaluation | null;
  toEvaluation: FieldMetadataFormulaEvaluation;
  isIndexed: boolean;
}) =>
  validateFieldMetadataComputedOnReadNotIndexedCrossEntity({
    fromFlatFieldMetadataMaps: {
      ...createEmptyFlatEntityMaps(),
      byUniversalIdentifier: {
        [TOTAL_FIELD_UNIVERSAL_IDENTIFIER]: buildTotalField(fromEvaluation),
      },
    } as never,
    optimisticUniversalFlatMaps: {
      flatFieldMetadataMaps: {
        ...createEmptyFlatEntityMaps(),
        byUniversalIdentifier: {
          [TOTAL_FIELD_UNIVERSAL_IDENTIFIER]: buildTotalField(toEvaluation),
        },
      },
      flatIndexMaps: {
        ...createEmptyFlatEntityMaps(),
        byUniversalIdentifier: isIndexed
          ? {
              [TOTAL_INDEX_UNIVERSAL_IDENTIFIER]: {
                name: 'IDX_TOTAL',
                universalFlatIndexFieldMetadatas: [
                  {
                    fieldMetadataUniversalIdentifier:
                      TOTAL_FIELD_UNIVERSAL_IDENTIFIER,
                  },
                ],
              },
            }
          : {},
      },
    } as never,
    orchestratorActionsReport: {
      fieldMetadata: {
        update: [
          {
            universalIdentifier: TOTAL_FIELD_UNIVERSAL_IDENTIFIER,
            update: { formula: buildTotalField(toEvaluation).formula },
          },
        ],
      },
    } as never,
  }).fieldMetadata;

describe('validateFieldMetadataComputedOnReadNotIndexedCrossEntity', () => {
  it.each([['WRITE_TIME'], ['STORED'], [null]] as const)(
    'rejects computing an indexed field on read when it was %s',
    (fromEvaluation) => {
      const errors = validate({
        fromEvaluation,
        toEvaluation: 'QUERY_TIME',
        isIndexed: true,
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].errors).toEqual([
        expect.objectContaining({
          code: FieldMetadataExceptionCode.FIELD_MUTATION_NOT_ALLOWED,
        }),
      ]);
    },
  );

  it('accepts computing a field on read once its index is gone', () => {
    expect(
      validate({
        fromEvaluation: 'WRITE_TIME',
        toEvaluation: 'QUERY_TIME',
        isIndexed: false,
      }),
    ).toEqual([]);
  });

  it('accepts switching an indexed formula between written evaluations', () => {
    expect(
      validate({
        fromEvaluation: 'WRITE_TIME',
        toEvaluation: 'STORED',
        isIndexed: true,
      }),
    ).toEqual([]);
  });

  it('accepts editing a formula that was already computed on read', () => {
    expect(
      validate({
        fromEvaluation: 'QUERY_TIME',
        toEvaluation: 'QUERY_TIME',
        isIndexed: true,
      }),
    ).toEqual([]);
  });
});
