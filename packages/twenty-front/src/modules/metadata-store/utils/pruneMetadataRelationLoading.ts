import { type MetadataRelationLoading } from '@/metadata-store/types/MetadataRelationLoading';

export const pruneMetadataRelationLoading = ({
  relationLoading,
  idsToKeep,
}: {
  relationLoading: MetadataRelationLoading;
  idsToKeep: Set<string>;
}): MetadataRelationLoading => {
  if (Object.keys(relationLoading).every((id) => idsToKeep.has(id))) {
    return relationLoading;
  }

  return Object.fromEntries(
    Object.entries(relationLoading).filter(([id]) => idsToKeep.has(id)),
  );
};
