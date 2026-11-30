import { useMetadataStoreRelationLoading } from '@/metadata-store/hooks/useMetadataStoreRelationLoading';
import { isNonEmptyString } from '@sniptt/guards';

export const useAreObjectViewsLoaded = (
  objectMetadataIds: (string | null | undefined)[],
) => {
  const { areRelationsLoaded } = useMetadataStoreRelationLoading(
    'objectMetadataItems',
  );

  return objectMetadataIds.every(
    (objectMetadataId) =>
      isNonEmptyString(objectMetadataId) &&
      areRelationsLoaded({ id: objectMetadataId, relations: ['views'] }),
  );
};
