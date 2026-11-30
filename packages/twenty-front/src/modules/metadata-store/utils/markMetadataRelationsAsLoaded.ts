import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { type MetadataRelationLoading } from '@/metadata-store/types/MetadataRelationLoading';
import { areMetadataRelationsLoaded } from '@/metadata-store/utils/areMetadataRelationsLoaded';

export const markMetadataRelationsAsLoaded = ({
  relationLoading,
  ids,
  relations,
}: {
  relationLoading: MetadataRelationLoading;
  ids: string[];
  relations: readonly MetadataEntityKey[];
}): MetadataRelationLoading => {
  const idsToMark = ids.filter(
    (id) => !areMetadataRelationsLoaded({ relationLoading, id, relations }),
  );

  if (idsToMark.length === 0) {
    return relationLoading;
  }

  const loadedRelations = Object.fromEntries(
    relations.map((relation) => [relation, true]),
  );

  return {
    ...relationLoading,
    ...Object.fromEntries(
      idsToMark.map((id) => [
        id,
        { ...relationLoading[id], ...loadedRelations },
      ]),
    ),
  };
};
