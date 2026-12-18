import {
  type FieldMetadataSettingsMapping,
  FieldMetadataType,
  RelationOnDeleteAction,
  RelationType,
} from 'twenty-shared/types';

import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { computeForeignKeyRebuild } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/field/services/utils/compute-foreign-key-rebuild.util';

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

describe('computeForeignKeyRebuild', () => {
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
        computeForeignKeyRebuild({
          flatFieldMetadata: buildRelationField({ onDelete: from }),
          updatedSettings: {
            relationType: RelationType.MANY_TO_ONE,
            onDelete: to,
          },
        }),
      ).toEqual({ onDelete: expected, isRelationTypeSwitch: false });
    },
  );

  it('should rebuild the foreign key when the settings leave relationType out', () => {
    const settingsWithoutRelationType = {
      onDelete: RelationOnDeleteAction.SET_NULL,
    } as FieldMetadataSettingsMapping['RELATION'];

    expect(
      computeForeignKeyRebuild({
        flatFieldMetadata: buildRelationField({
          onDelete: RelationOnDeleteAction.CASCADE,
        }),
        updatedSettings: settingsWithoutRelationType,
      }),
    ).toEqual({ onDelete: 'SET NULL', isRelationTypeSwitch: false });
  });

  it.each([
    {
      from: RelationOnDeleteAction.SET_NULL,
      to: RelationOnDeleteAction.SET_NULL,
    },
    { from: undefined, to: RelationOnDeleteAction.CASCADE },
    { from: RelationOnDeleteAction.CASCADE, to: undefined },
  ])('should keep the foreign key when it stays $to', ({ from, to }) => {
    expect(
      computeForeignKeyRebuild({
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
      computeForeignKeyRebuild({
        flatFieldMetadata: buildRelationField({
          onDelete: RelationOnDeleteAction.SET_NULL,
        }),
        updatedSettings: { relationType: RelationType.ONE_TO_MANY },
      }),
    ).toBeUndefined();
  });

  it('should rebuild the foreign key when the relation becomes many to one again', () => {
    expect(
      computeForeignKeyRebuild({
        flatFieldMetadata: buildRelationField({
          relationType: RelationType.ONE_TO_MANY,
        }),
        updatedSettings: {
          relationType: RelationType.MANY_TO_ONE,
          onDelete: RelationOnDeleteAction.SET_NULL,
        },
      }),
    ).toEqual({ onDelete: 'SET NULL', isRelationTypeSwitch: true });
  });

  it('should ignore an update without settings', () => {
    expect(
      computeForeignKeyRebuild({
        flatFieldMetadata: buildRelationField(),
        updatedSettings: undefined,
      }),
    ).toBeUndefined();
  });
});
