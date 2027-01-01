import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getImageIdentifierFieldMetadataItem } from '@/object-metadata/utils/getImageIdentifierFieldMetadataItem';
import {
  StandardObjectNameSingular,
  FieldMetadataType,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

export const getAvatarShape = (
  objectMetadataItem?: Pick<
    EnrichedObjectMetadataItem,
    'fields' | 'imageIdentifierFieldMetadataId' | 'nameSingular'
  >,
) => {
  if (!isDefined(objectMetadataItem)) {
    return 'circle';
  }

  if (
    objectMetadataItem.nameSingular ===
    StandardObjectNameSingular.WorkspaceMember
  ) {
    return 'circle';
  }

  const imageIdentifierFieldMetadataItem =
    getImageIdentifierFieldMetadataItem(objectMetadataItem);

  if (isDefined(imageIdentifierFieldMetadataItem)) {
    switch (imageIdentifierFieldMetadataItem.type) {
      case FieldMetadataType.LINKS:
        return 'square';
      case FieldMetadataType.FILES:
      case FieldMetadataType.AVATAR:
      case FieldMetadataType.ICON:
        return 'circle';
    }
  }

  if (
    objectMetadataItem.nameSingular === StandardObjectNameSingular.Task ||
    objectMetadataItem.nameSingular === StandardObjectNameSingular.Note
  ) {
    return 'rounded-square';
  }

  return 'circle';
};
