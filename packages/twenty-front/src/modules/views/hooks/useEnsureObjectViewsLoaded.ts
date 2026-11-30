import { useEnsureMetadataRelationLoaded } from '@/metadata-store/hooks/useEnsureMetadataRelationLoaded';

export const useEnsureObjectViewsLoaded = (
  objectMetadataIds: (string | null | undefined)[],
) => {
  const { isMetadataRelationLoaded } = useEnsureMetadataRelationLoaded({
    relation: 'views',
    parentIds: objectMetadataIds,
  });

  return { areObjectViewsLoaded: isMetadataRelationLoaded };
};
