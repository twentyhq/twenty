import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';
import {
  type FieldPermission,
  RelationType,
} from '~/generated-metadata/graphql';

// The inverse field exposes the same link, so restricting one side of a relation restricts both
export const getInverseRelationFieldPermission = ({
  fieldPermission,
  fieldMetadataItem,
  fieldPermissions,
}: {
  fieldPermission: Pick<
    FieldPermission,
    'roleId' | 'canReadFieldValue' | 'canUpdateFieldValue'
  >;
  fieldMetadataItem: Pick<FieldMetadataItem, 'type' | 'relation'>;
  fieldPermissions: FieldPermission[];
}): FieldPermission | undefined => {
  const { relation } = fieldMetadataItem;

  if (
    fieldMetadataItem.type !== FieldMetadataType.RELATION ||
    !isDefined(relation) ||
    (relation.type !== RelationType.ONE_TO_MANY &&
      relation.type !== RelationType.MANY_TO_ONE)
  ) {
    return undefined;
  }

  const inverseFieldPermission = fieldPermissions.find(
    ({ fieldMetadataId }) =>
      fieldMetadataId === relation.targetFieldMetadata.id,
  );

  return {
    ...(inverseFieldPermission ?? {
      id: v4(),
      roleId: fieldPermission.roleId,
      objectMetadataId: relation.targetObjectMetadata.id,
      fieldMetadataId: relation.targetFieldMetadata.id,
    }),
    canReadFieldValue: fieldPermission.canReadFieldValue,
    canUpdateFieldValue: fieldPermission.canUpdateFieldValue,
  };
};
