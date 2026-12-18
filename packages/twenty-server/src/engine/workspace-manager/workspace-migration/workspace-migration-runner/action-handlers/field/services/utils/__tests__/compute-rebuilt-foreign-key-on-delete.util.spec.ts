import {
  FieldMetadataType,
  RelationOnDeleteAction,
  RelationType,
} from 'twenty-shared/types';

import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { computeRebuiltForeignKeyOnDelete } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/field/services/utils/compute-rebuilt-foreign-key-on-delete.util';

const buildRelationField = ({
  relationType = RelationType.MANY_TO_ONE,
  onDelete,
}: {
  relationType?: RelationType;
  onDelete?: RelationOnDeleteAction;
} = {}) =>
  getFlatFieldMetadataMock({
    universalIdentifier: 'batch-relation-field',
    objectMetadataId: 'person-object-id',
    type: FieldMetadataType.RELATION,
    name: 'batch',
    settings: { relationType, onDelete },
  });

describe('computeRebuiltForeignKeyOnDelete', () => {
  it.each([
    {
      from: RelationOnDeleteAction.SET_NULL,
      to: RelationOnDeleteAction.CASCADE,
      expected: 'CASCADE',
    },
    {
      from: undefined,
      to: RelationOnDeleteAction.SET_NULL,
      expected: 'SET NULL',
    },
    {
      from: RelationOnDeleteAction.CASCADE,
      to: RelationOnDeleteAction.RESTRICT,
      expected: 'RESTRICT',
    },
  ])(
    'should rebuild the foreign key from $from to $to',
    ({ from, to, expected }) => {
      expect(
        computeRebuiltForeignKeyOnDelete({
          flatFieldMetadata: buildRelationField({ onDelete: from }),
          updatedSettings: {
            relationType: RelationType.MANY_TO_ONE,
            onDelete: to,
          },
        }),
      ).toBe(expected);
    },
  );

  it.each([
    {
      from: RelationOnDeleteAction.SET_NULL,
      to: RelationOnDeleteAction.SET_NULL,
    },
    { from: undefined, to: RelationOnDeleteAction.CASCADE },
    { from: RelationOnDeleteAction.CASCADE, to: undefined },
  ])('should keep the foreign key when it stays $to', ({ from, to }) => {
    expect(
      computeRebuiltForeignKeyOnDelete({
        flatFieldMetadata: buildRelationField({ onDelete: from }),
        updatedSettings: {
          relationType: RelationType.MANY_TO_ONE,
          onDelete: to,
        },
      }),
    ).toBeUndefined();
  });

  it('should keep the foreign key when the relation becomes one to many', () => {
    expect(
      computeRebuiltForeignKeyOnDelete({
        flatFieldMetadata: buildRelationField({
          onDelete: RelationOnDeleteAction.SET_NULL,
        }),
        updatedSettings: { relationType: RelationType.ONE_TO_MANY },
      }),
    ).toBeUndefined();
  });

  it('should not build a foreign key when the relation becomes many to one', () => {
    expect(
      computeRebuiltForeignKeyOnDelete({
        flatFieldMetadata: buildRelationField({
          relationType: RelationType.ONE_TO_MANY,
        }),
        updatedSettings: {
          relationType: RelationType.MANY_TO_ONE,
          onDelete: RelationOnDeleteAction.CASCADE,
        },
      }),
    ).toBeUndefined();
  });

  it('should ignore an update without settings', () => {
    expect(
      computeRebuiltForeignKeyOnDelete({
        flatFieldMetadata: buildRelationField(),
        updatedSettings: undefined,
      }),
    ).toBeUndefined();
  });
});
