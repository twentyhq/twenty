import {
  FieldMetadataType,
  RelationOnDeleteAction,
  RelationType,
} from 'twenty-shared/types';

import { FieldMetadataExceptionCode } from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import { type MorphOrRelationFieldMetadataType } from 'src/engine/metadata-modules/field-metadata/types/morph-or-relation-field-metadata-type.type';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { validateCrossApplicationRelationOnDelete } from 'src/engine/metadata-modules/flat-field-metadata/validators/utils/validate-cross-application-relation-on-delete.util';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';

const APPLICATION_ID = 'application-universal-identifier';
const OWN_OBJECT_ID = 'own-object-universal-identifier';
const OTHER_OBJECT_ID = 'other-object-universal-identifier';

const flatObjectMetadataMaps = {
  byUniversalIdentifier: {
    [OWN_OBJECT_ID]: getFlatObjectMetadataMock({
      universalIdentifier: OWN_OBJECT_ID,
      applicationUniversalIdentifier: APPLICATION_ID,
    }),
    [OTHER_OBJECT_ID]: getFlatObjectMetadataMock({
      universalIdentifier: OTHER_OBJECT_ID,
      applicationUniversalIdentifier: 'other-application-universal-identifier',
    }),
  },
};

const buildField = ({
  onDelete,
  relationType = RelationType.MANY_TO_ONE,
  objectMetadataUniversalIdentifier = OTHER_OBJECT_ID,
  type = FieldMetadataType.RELATION,
}: {
  onDelete?: RelationOnDeleteAction;
  relationType?: RelationType;
  objectMetadataUniversalIdentifier?: string;
  type?: MorphOrRelationFieldMetadataType;
} = {}) =>
  getFlatFieldMetadataMock({
    universalIdentifier: 'field-universal-identifier',
    objectMetadataId: 'object-id',
    type,
    applicationUniversalIdentifier: APPLICATION_ID,
    objectMetadataUniversalIdentifier,
    universalSettings: { relationType, onDelete },
  }) as UniversalFlatFieldMetadata<MorphOrRelationFieldMetadataType>;

const validate = ({
  field,
  existingField,
  isSystemBuild = false,
}: {
  field: UniversalFlatFieldMetadata<MorphOrRelationFieldMetadataType>;
  existingField?: UniversalFlatFieldMetadata<MorphOrRelationFieldMetadataType>;
  isSystemBuild?: boolean;
}) =>
  validateCrossApplicationRelationOnDelete({
    universalFlatFieldMetadata: field,
    existingUniversalFlatFieldMetadata: existingField,
    flatObjectMetadataMaps,
    buildOptions: { isSystemBuild },
  });

const CASCADE_ERROR = expect.objectContaining({
  code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
  message:
    'A relation on an object owned by another application cannot cascade on delete, set onDelete to SET_NULL',
});

describe('validateCrossApplicationRelationOnDelete', () => {
  describe('on creation', () => {
    it.each([FieldMetadataType.RELATION, FieldMetadataType.MORPH_RELATION])(
      'should refuse a cascading %s on the object of another application',
      (type) => {
        expect(
          validate({
            field: buildField({
              type,
              onDelete: RelationOnDeleteAction.CASCADE,
            }),
          }),
        ).toEqual([CASCADE_ERROR]);
      },
    );

    it('should refuse an omitted onDelete, which the foreign key turns into a cascade', () => {
      expect(validate({ field: buildField() })).toEqual([CASCADE_ERROR]);
    });

    it.each([
      RelationOnDeleteAction.SET_NULL,
      RelationOnDeleteAction.RESTRICT,
      RelationOnDeleteAction.NO_ACTION,
    ])('should accept %s', (onDelete) => {
      expect(validate({ field: buildField({ onDelete }) })).toEqual([]);
    });

    it('should accept the one to many side, which has no foreign key', () => {
      expect(
        validate({
          field: buildField({ relationType: RelationType.ONE_TO_MANY }),
        }),
      ).toEqual([]);
    });

    it.each([RelationOnDeleteAction.CASCADE, undefined])(
      'should accept onDelete %s on an object of the same application',
      (onDelete) => {
        expect(
          validate({
            field: buildField({
              onDelete,
              objectMetadataUniversalIdentifier: OWN_OBJECT_ID,
            }),
          }),
        ).toEqual([]);
      },
    );

    it('should accept a cascade from a system build', () => {
      expect(
        validate({
          field: buildField({ onDelete: RelationOnDeleteAction.CASCADE }),
          isSystemBuild: true,
        }),
      ).toEqual([]);
    });
  });

  describe('on update', () => {
    it.each([RelationOnDeleteAction.CASCADE, undefined])(
      'should refuse to switch from SET_NULL to %s',
      (onDelete) => {
        expect(
          validate({
            field: buildField({ onDelete }),
            existingField: buildField({
              onDelete: RelationOnDeleteAction.SET_NULL,
            }),
          }),
        ).toEqual([CASCADE_ERROR]);
      },
    );

    it('should refuse to drop onDelete by switching to one to many', () => {
      expect(
        validate({
          field: buildField({ relationType: RelationType.ONE_TO_MANY }),
          existingField: buildField({
            onDelete: RelationOnDeleteAction.SET_NULL,
          }),
        }),
      ).toEqual([CASCADE_ERROR]);
    });

    it.each([
      { from: RelationOnDeleteAction.CASCADE, to: undefined },
      { from: undefined, to: RelationOnDeleteAction.CASCADE },
      { from: undefined, to: undefined },
      {
        from: RelationOnDeleteAction.CASCADE,
        to: RelationOnDeleteAction.CASCADE,
      },
      {
        from: RelationOnDeleteAction.CASCADE,
        to: RelationOnDeleteAction.SET_NULL,
      },
    ])(
      'should accept an update of a field that already cascades, from $from to $to',
      ({ from, to }) => {
        expect(
          validate({
            field: buildField({ onDelete: to }),
            existingField: buildField({ onDelete: from }),
          }),
        ).toEqual([]);
      },
    );
  });
});
