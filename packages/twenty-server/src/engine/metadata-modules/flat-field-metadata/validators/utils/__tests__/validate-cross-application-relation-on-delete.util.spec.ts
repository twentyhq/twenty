import { RelationOnDeleteAction, RelationType } from 'twenty-shared/types';

import { FieldMetadataExceptionCode } from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import { validateCrossApplicationRelationOnDelete } from 'src/engine/metadata-modules/flat-field-metadata/validators/utils/validate-cross-application-relation-on-delete.util';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';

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
}: {
  onDelete?: RelationOnDeleteAction;
  relationType?: RelationType;
  objectMetadataUniversalIdentifier?: string;
} = {}) => ({
  applicationUniversalIdentifier: APPLICATION_ID,
  objectMetadataUniversalIdentifier,
  universalSettings: { relationType, onDelete },
});

const validate = ({
  field,
  existingField,
  isSystemBuild = false,
}: {
  field: ReturnType<typeof buildField>;
  existingField?: ReturnType<typeof buildField>;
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
    'A relation on an object owned by another application cannot cascade on delete, set onDelete to SET_NULL or RESTRICT',
});

describe('validateCrossApplicationRelationOnDelete', () => {
  describe('on creation', () => {
    it('should refuse a cascade on the object of another application', () => {
      expect(
        validate({
          field: buildField({ onDelete: RelationOnDeleteAction.CASCADE }),
        }),
      ).toEqual([CASCADE_ERROR]);
    });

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

    it('should refuse a cascade from settings that leave relationType out', () => {
      const settingsWithoutRelationType = {
        onDelete: RelationOnDeleteAction.CASCADE,
      } as ReturnType<typeof buildField>['universalSettings'];

      expect(
        validate({
          field: {
            ...buildField(),
            universalSettings: settingsWithoutRelationType,
          },
          existingField: buildField({
            onDelete: RelationOnDeleteAction.SET_NULL,
          }),
        }),
      ).toEqual([CASCADE_ERROR]);
    });

    it('should accept a switch from many to one to one to many', () => {
      expect(
        validate({
          field: buildField({ relationType: RelationType.ONE_TO_MANY }),
          existingField: buildField({
            onDelete: RelationOnDeleteAction.SET_NULL,
          }),
        }),
      ).toEqual([]);
    });

    it('should refuse a switch from one to many to a cascading many to one', () => {
      expect(
        validate({
          field: buildField({ onDelete: RelationOnDeleteAction.CASCADE }),
          existingField: buildField({ relationType: RelationType.ONE_TO_MANY }),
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
