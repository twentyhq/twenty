import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { getDefaultObjectPermissions } from '@/object-metadata/utils/getDefaultObjectPermissions';
import { getPermittedFields } from '@/object-metadata/utils/getPermittedFields';
import { CustomError, isDefined } from 'twenty-shared/utils';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const companyObjectMetadataItem = getMockObjectMetadataItemOrThrow('company');

const getCompanyFieldOrThrow = (fieldName: string): FieldMetadataItem =>
  getMockFieldMetadataItemOrThrow({
    objectMetadataItem: companyObjectMetadataItem,
    fieldName,
  });

describe('getPermittedFields', () => {
  it('should split fields by their read and update restrictions', () => {
    const nameField = getCompanyFieldOrThrow('name');
    const employeesField = getCompanyFieldOrThrow('employees');
    const domainNameField = getCompanyFieldOrThrow('domainName');
    const addressField = getCompanyFieldOrThrow('address');

    expect(
      getPermittedFields({
        fields: [nameField, employeesField, domainNameField, addressField],
        objectPermissions: {
          unreadableFields: [employeesField.id, addressField.id],
          uneditableFields: [employeesField.id, domainNameField.id],
        },
        objectPermissionsByObjectMetadataId: {},
      }),
    ).toEqual({
      readableFields: [nameField, domainNameField],
      updatableFields: [nameField, addressField],
    });
  });

  describe('morph relation fields', () => {
    const targetField = getMockFieldMetadataItemOrThrow({
      objectMetadataItem: getMockObjectMetadataItemOrThrow('taskTarget'),
      fieldName: 'target',
    });
    const headField: FieldMetadataItem = {
      ...targetField,
      id: '6f1c0e0a-5d3b-4c6e-9a51-3b8f6e2d7c40',
    };
    const morphRelations = headField.morphRelations ?? [];
    const [firstMorphRelation] = morphRelations;

    const getTargetNames = (field: FieldMetadataItem | undefined) =>
      field?.morphRelations?.map(
        (morphRelation) => morphRelation.targetObjectMetadata.nameSingular,
      );

    it('should drop only the targets the role cannot read or update', () => {
      const { readableFields, updatableFields } = getPermittedFields({
        fields: [headField],
        objectPermissions: {
          unreadableFields: [firstMorphRelation.sourceFieldMetadata.id],
          uneditableFields: [firstMorphRelation.sourceFieldMetadata.id],
        },
        objectPermissionsByObjectMetadataId: {},
      });

      const expectedTargetNames = getTargetNames(headField)?.slice(1);

      expect(getTargetNames(readableFields[0])).toEqual(expectedTargetNames);
      expect(getTargetNames(updatableFields[0])).toEqual(expectedTargetNames);
    });

    it('should drop the field when its head is restricted', () => {
      expect(
        getPermittedFields({
          fields: [headField],
          objectPermissions: {
            unreadableFields: [headField.id],
            uneditableFields: [],
          },
          objectPermissionsByObjectMetadataId: {},
        }),
      ).toEqual({ readableFields: [], updatableFields: [headField] });
    });

    it('should keep the field without targets when no target is readable', () => {
      const { readableFields, updatableFields } = getPermittedFields({
        fields: [headField],
        objectPermissions: {
          unreadableFields: morphRelations.map(
            (morphRelation) => morphRelation.sourceFieldMetadata.id,
          ),
          uneditableFields: [],
        },
        objectPermissionsByObjectMetadataId: {},
      });

      expect(getTargetNames(readableFields[0])).toEqual([]);
      expect(updatableFields).toEqual([headField]);
    });
  });

  describe('one-to-many relation fields', () => {
    const peopleField = getCompanyFieldOrThrow('people');
    const peopleRelation = peopleField.relation;

    if (!isDefined(peopleRelation)) {
      throw new CustomError(
        'The people field of the company mock has no relation',
        'MOCK_RELATION_NOT_FOUND',
      );
    }

    const personObjectMetadataId = peopleRelation.targetObjectMetadata.id;
    const personCompanyFieldId = peopleRelation.targetFieldMetadata.id;

    it('should not be readable when the target field is unreadable', () => {
      expect(
        getPermittedFields({
          fields: [peopleField],
          objectPermissions: { unreadableFields: [], uneditableFields: [] },
          objectPermissionsByObjectMetadataId: {
            [personObjectMetadataId]: {
              ...getDefaultObjectPermissions(),
              unreadableFields: [personCompanyFieldId],
            },
          },
        }),
      ).toEqual({ readableFields: [], updatableFields: [peopleField] });
    });

    it('should stay readable when another field of the target object is unreadable', () => {
      expect(
        getPermittedFields({
          fields: [peopleField],
          objectPermissions: { unreadableFields: [], uneditableFields: [] },
          objectPermissionsByObjectMetadataId: {
            [personObjectMetadataId]: {
              ...getDefaultObjectPermissions(),
              unreadableFields: ['another-field-id'],
            },
          },
        }).readableFields,
      ).toEqual([peopleField]);
    });
  });
});
