import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type ObjectPermissionsByObjectMetadataId } from '@/object-metadata/types/ObjectPermissionsByObjectMetadataId';
import { getFieldPermissions } from '@/object-metadata/utils/getFieldPermissions';
import { getObjectPermissionsForObject } from '@/object-metadata/utils/getObjectPermissionsForObject';
import { isDefined, isFormulaFieldMetadata } from 'twenty-shared/utils';
import { type ObjectRecordsPermissions } from 'twenty-shared/types';
import { RelationType } from '~/generated-metadata/graphql';

type GetPermittedFieldsArgs = {
  fields: FieldMetadataItem[];
  objectPermissions: Pick<
    ObjectRecordsPermissions,
    'unreadableFields' | 'uneditableFields'
  >;
  objectPermissionsByObjectMetadataId: ObjectPermissionsByObjectMetadataId;
};

// The server loads a one-to-many relation through the column of its target field
const isOneToManyRelationTargetFieldReadable = ({
  field,
  objectPermissionsByObjectMetadataId,
}: {
  field: Pick<FieldMetadataItem, 'relation'>;
  objectPermissionsByObjectMetadataId: ObjectPermissionsByObjectMetadataId;
}): boolean => {
  if (
    !isDefined(field.relation) ||
    field.relation.type !== RelationType.ONE_TO_MANY
  ) {
    return true;
  }

  return getFieldPermissions({
    objectPermissions: getObjectPermissionsForObject(
      objectPermissionsByObjectMetadataId,
      field.relation.targetObjectMetadata.id,
    ),
    fieldMetadataId: field.relation.targetFieldMetadata.id,
  }).canReadField;
};

const getFieldWithPermittedMorphTargets = ({
  field,
  objectPermissions,
  permission,
}: {
  field: FieldMetadataItem;
  objectPermissions: GetPermittedFieldsArgs['objectPermissions'];
  permission: 'canReadField' | 'canUpdateField';
}): FieldMetadataItem => {
  if (!isDefined(field.morphRelations)) {
    return field;
  }

  const permittedMorphRelations = field.morphRelations.filter(
    (morphRelation) =>
      getFieldPermissions({
        objectPermissions,
        fieldMetadataId: morphRelation.sourceFieldMetadata.id,
      })[permission],
  );

  return permittedMorphRelations.length === field.morphRelations.length
    ? field
    : { ...field, morphRelations: permittedMorphRelations };
};

export const getPermittedFields = ({
  fields,
  objectPermissions,
  objectPermissionsByObjectMetadataId,
}: GetPermittedFieldsArgs) => {
  const readableFields: FieldMetadataItem[] = [];
  const updatableFields: FieldMetadataItem[] = [];

  for (const field of fields) {
    const { canReadField, canUpdateField } = getFieldPermissions({
      objectPermissions,
      fieldMetadataId: field.id,
    });

    if (
      canReadField &&
      isOneToManyRelationTargetFieldReadable({
        field,
        objectPermissionsByObjectMetadataId,
      })
    ) {
      readableFields.push(
        getFieldWithPermittedMorphTargets({
          field,
          objectPermissions,
          permission: 'canReadField',
        }),
      );
    }

    if (canUpdateField && !isFormulaFieldMetadata(field)) {
      updatableFields.push(
        getFieldWithPermittedMorphTargets({
          field,
          objectPermissions,
          permission: 'canUpdateField',
        }),
      );
    }
  }

  return { readableFields, updatableFields };
};
