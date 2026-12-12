import { FieldMetadataType } from 'twenty-shared/types';

import { selectStoredFormulaFieldsToBackfill } from 'src/engine/core-modules/stored-formula-field/utils/select-stored-formula-fields-to-backfill.util';
import { addAllFlatEntitiesToFlatEntityMaps } from 'src/engine/core-modules/application/application-manifest/utils/__tests__/add-all-flat-entities-to-flat-entity-maps.test-util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { getCompiledObjectFormulaFields } from 'src/engine/metadata-modules/formula-field/utils/compile-object-formula-fields.util';
import {
  FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
  FORMULA_GADGET_FLAT_OBJECT_METADATA_MOCK,
  FORMULA_SUPPLIER_FLAT_OBJECT_METADATA_MOCK,
} from 'src/engine/metadata-modules/formula-field/__mocks__/formula-field-flat-entity-maps.mock';

const buildDoubledField = (
  name: string,
  sourceFieldUniversalIdentifier: string,
) =>
  getFlatFieldMetadataMock({
    id: `supplier-${name}`,
    universalIdentifier: `supplier-${name}-uid`,
    name,
    type: FieldMetadataType.NUMBER,
    objectMetadataId: FORMULA_SUPPLIER_FLAT_OBJECT_METADATA_MOCK.id,
    objectMetadataUniversalIdentifier:
      FORMULA_SUPPLIER_FLAT_OBJECT_METADATA_MOCK.universalIdentifier,
    formula: {
      tree: {
        type: 'ARITHMETIC',
        operator: 'MULTIPLY',
        left: {
          type: 'FIELD',
          fieldUniversalIdentifier: sourceFieldUniversalIdentifier,
        },
        right: { type: 'LITERAL', value: 2 },
      },
      evaluation: 'STORED',
    },
  });

const DOUBLED_COUNT = buildDoubledField(
  'doubledCount',
  'supplier-gadget-count-uid',
);
const QUADRUPLED_COUNT = buildDoubledField(
  'quadrupledCount',
  DOUBLED_COUNT.universalIdentifier,
);
const DERIVED_COUNT_FIELDS = [QUADRUPLED_COUNT, DOUBLED_COUNT];

const SUPPLIER_FLAT_OBJECT_METADATA = {
  ...FORMULA_SUPPLIER_FLAT_OBJECT_METADATA_MOCK,
  fieldIds: [
    ...FORMULA_SUPPLIER_FLAT_OBJECT_METADATA_MOCK.fieldIds,
    ...DERIVED_COUNT_FIELDS.map(({ id }) => id),
  ],
  fieldUniversalIdentifiers: [
    ...FORMULA_SUPPLIER_FLAT_OBJECT_METADATA_MOCK.fieldUniversalIdentifiers,
    ...DERIVED_COUNT_FIELDS.map(
      ({ universalIdentifier }) => universalIdentifier,
    ),
  ],
};

const selectSupplierFieldNames = (formulaFieldMetadataIds: string[]) =>
  selectStoredFormulaFieldsToBackfill({
    formulaFields: getCompiledObjectFormulaFields({
      flatObjectMetadata: SUPPLIER_FLAT_OBJECT_METADATA,
      flatObjectMetadataMaps: addAllFlatEntitiesToFlatEntityMaps({
        flatEntities: [
          SUPPLIER_FLAT_OBJECT_METADATA,
          FORMULA_GADGET_FLAT_OBJECT_METADATA_MOCK,
        ],
        flatEntityMaps: createEmptyFlatEntityMaps(),
      }),
      flatFieldMetadataMaps: addAllFlatEntitiesToFlatEntityMaps({
        flatEntities: DERIVED_COUNT_FIELDS,
        flatEntityMaps: FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
      }),
      schemaName: 'workspace',
    }).formulaFields,
    formulaFieldMetadataIds,
  })
    .map(({ flatFieldMetadata }) => flatFieldMetadata.name)
    .sort();

describe('selectStoredFormulaFieldsToBackfill', () => {
  it('should select a requested formula alone when no written formula of the record reads it', () => {
    expect(selectSupplierFieldNames([QUADRUPLED_COUNT.id])).toEqual([
      'quadrupledCount',
    ]);
  });

  it('should select the direct and transitive same-record readers of a requested formula', () => {
    expect(selectSupplierFieldNames(['supplier-gadget-count'])).toEqual([
      'doubledCount',
      'gadgetCount',
      'quadrupledCount',
    ]);
  });
});
