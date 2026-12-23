import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type ObjectPermissionsByObjectMetadataId } from '@/object-metadata/types/ObjectPermissionsByObjectMetadataId';
import { getAvatarImageIdentifierFieldMetadataItem } from '@/object-metadata/utils/getAvatarImageIdentifierFieldMetadataItem';
import { getObjectPermissionsForObject } from '@/object-metadata/utils/getObjectPermissionsForObject';
import { isObjectReadOnly } from '@/object-record/read-only/utils/isObjectReadOnly';
import { isRecordFieldReadOnly } from '@/object-record/read-only/utils/isRecordFieldReadOnly';
import { isDefined } from 'twenty-shared/utils';

export const canChangeRecordAvatar = ({
  objectMetadataItem,
  objectPermissionsByObjectMetadataId,
  isLayoutCustomizationModeEnabled,
}: {
  objectMetadataItem:
    | Pick<
        EnrichedObjectMetadataItem,
        | 'id'
        | 'fields'
        | 'imageIdentifierFieldMetadataId'
        | 'isUIEditable'
        | 'isRemote'
      >
    | undefined;
  objectPermissionsByObjectMetadataId: ObjectPermissionsByObjectMetadataId;
  isLayoutCustomizationModeEnabled: boolean;
}) => {
  if (!isDefined(objectMetadataItem)) {
    return false;
  }

  const avatarFieldMetadataItem =
    getAvatarImageIdentifierFieldMetadataItem(objectMetadataItem);

  if (!isDefined(avatarFieldMetadataItem)) {
    return false;
  }

  return !isRecordFieldReadOnly({
    isRecordReadOnly: isObjectReadOnly({
      isLayoutCustomizationModeEnabled,
      objectPermissions: getObjectPermissionsForObject(
        objectPermissionsByObjectMetadataId,
        objectMetadataItem.id,
      ),
      objectMetadataItem,
    }),
    objectMetadataId: objectMetadataItem.id,
    fieldMetadataItem: avatarFieldMetadataItem,
    objectPermissionsByObjectMetadataId,
  });
};
