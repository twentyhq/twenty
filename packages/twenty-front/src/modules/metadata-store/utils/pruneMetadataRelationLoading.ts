import { type MetadataRelationLoading } from '@/metadata-store/types/MetadataRelationLoading';

export const pruneMetadataRelationLoading = ({
  relationLoading,
  existingIds,
}: {
  relationLoading: MetadataRelationLoading;
  existingIds: Set<string>;
}): MetadataRelationLoading => {
  if (Object.keys(relationLoading).every((id) => existingIds.has(id))) {
    return relationLoading;
  }

  return Object.fromEntries(
    Object.entries(relationLoading).filter(([id]) => existingIds.has(id)),
  );
};
