import { type MetadataOneToManyParentEntityKey } from '@/metadata-store/types/MetadataOneToManyParentEntityKey';
import { getMetadataOneToManyRelations } from '@/metadata-store/utils/getMetadataOneToManyRelations';

export const isOneToManyLoaded = ({
  parentMetadataEntityKey,
  parent,
}: {
  parentMetadataEntityKey: MetadataOneToManyParentEntityKey;
  parent: object;
}): boolean =>
  Object.values(getMetadataOneToManyRelations(parentMetadataEntityKey)).every(
    ({ foreignKeyAggregator }) =>
      Array.isArray((parent as Record<string, unknown>)[foreignKeyAggregator]),
  );
