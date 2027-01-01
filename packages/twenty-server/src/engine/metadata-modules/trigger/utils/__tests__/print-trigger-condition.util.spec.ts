import { FieldMetadataType } from 'twenty-shared/types';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { printTriggerCondition } from 'src/engine/metadata-modules/trigger/utils/print-trigger-condition.util';
import { addFlatEntityToFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/utils/add-flat-entity-to-flat-entity-maps-through-mutation-or-throw.util';

const buildMaps = () => {
  const flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata> =
    createEmptyFlatEntityMaps();
  const flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata> =
    createEmptyFlatEntityMaps();

  addFlatEntityToFlatEntityMapsThroughMutationOrThrow({
    flatEntity: getFlatObjectMetadataMock({
      id: 'company-id',
      universalIdentifier: 'company',
      nameSingular: 'company',
      fieldIds: ['employees-id'],
    }),
    flatEntityMapsToMutate: flatObjectMetadataMaps,
  });
  addFlatEntityToFlatEntityMapsThroughMutationOrThrow({
    flatEntity: getFlatFieldMetadataMock({
      id: 'employees-id',
      universalIdentifier: 'employees',
      objectMetadataId: 'company-id',
      type: FieldMetadataType.NUMBER,
      name: 'headcount',
    }),
    flatEntityMapsToMutate: flatFieldMetadataMaps,
  });

  return { flatObjectMetadataMaps, flatFieldMetadataMaps };
};

const READ_EMPLOYEES_TREE = {
  type: 'COMPARISON',
  operator: 'GREATER_THAN',
  left: { type: 'FIELD', fieldUniversalIdentifier: 'employees' },
  right: { type: 'LITERAL', value: 100 },
};

describe('printTriggerCondition', () => {
  it('should print the tree with the current field names', () => {
    expect(
      printTriggerCondition({
        settings: {
          objectMetadataId: 'company-id',
          action: 'updated',
          conditionTree: READ_EMPLOYEES_TREE,
        },
        ...buildMaps(),
      }),
    ).toBe('headcount > 100');
  });

  it('should print a field that is gone as a name no field can take', () => {
    expect(
      printTriggerCondition({
        settings: { action: 'updated', conditionTree: READ_EMPLOYEES_TREE },
        ...buildMaps(),
      }),
    ).toBe('missingField_employees > 100');
  });

  it('should print nothing without a condition', () => {
    expect(
      printTriggerCondition({
        settings: { objectMetadataId: 'company-id' },
        ...buildMaps(),
      }),
    ).toBeUndefined();
  });
});
