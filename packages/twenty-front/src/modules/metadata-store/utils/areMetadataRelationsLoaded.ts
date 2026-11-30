import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { type MetadataRelationLoading } from '@/metadata-store/types/MetadataRelationLoading';

export const areMetadataRelationsLoaded = ({
  relationLoading,
  id,
  relations,
}: {
  relationLoading: MetadataRelationLoading;
  id: string;
  relations: readonly MetadataEntityKey[];
}): boolean =>
  relations.every((relation) => relationLoading[id]?.[relation] === true);
