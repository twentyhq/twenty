import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { filterUserFacingFieldMetadataItems } from '@/object-metadata/utils/filterUserFacingFieldMetadataItems';

export const getUserFacingFieldMetadataItemsSortedByLabel = (
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'fields'>,
) =>
  objectMetadataItem.fields
    .filter(filterUserFacingFieldMetadataItems)
    .sort((fieldA, fieldB) => fieldA.label.localeCompare(fieldB.label));
