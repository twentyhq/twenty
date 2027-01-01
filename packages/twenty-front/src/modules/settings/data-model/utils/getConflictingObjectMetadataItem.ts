import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { isDefined } from 'twenty-shared/utils';

type GetConflictingObjectMetadataItemParams = {
  objectMetadataItems: EnrichedObjectMetadataItem[];
  nameSingular?: string;
  namePlural?: string;
};

export const getConflictingObjectMetadataItem = ({
  objectMetadataItems,
  nameSingular,
  namePlural,
}: GetConflictingObjectMetadataItemParams):
  | EnrichedObjectMetadataItem
  | undefined => {
  if (!isDefined(nameSingular) && !isDefined(namePlural)) {
    return undefined;
  }

  return objectMetadataItems.find((objectMetadataItem) => {
    const hasSingularConflict =
      isDefined(nameSingular) &&
      nameSingular === objectMetadataItem.nameSingular;
    const hasPluralConflict =
      isDefined(namePlural) && namePlural === objectMetadataItem.namePlural;

    return hasSingularConflict || hasPluralConflict;
  });
};
