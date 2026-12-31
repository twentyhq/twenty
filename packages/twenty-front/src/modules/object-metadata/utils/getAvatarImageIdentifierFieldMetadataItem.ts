import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { getImageIdentifierFieldMetadataItem } from '@/object-metadata/utils/getImageIdentifierFieldMetadataItem';
import { FieldMetadataType } from '~/generated-metadata/graphql';

export const getAvatarImageIdentifierFieldMetadataItem = (
  objectMetadataItem: Pick<
    EnrichedObjectMetadataItem,
    'fields' | 'imageIdentifierFieldMetadataId'
  >,
): FieldMetadataItem | undefined => {
  const imageIdentifierFieldMetadataItem =
    getImageIdentifierFieldMetadataItem(objectMetadataItem);

  return imageIdentifierFieldMetadataItem?.type === FieldMetadataType.AVATAR ||
    imageIdentifierFieldMetadataItem?.type === FieldMetadataType.ICON
    ? imageIdentifierFieldMetadataItem
    : undefined;
};
