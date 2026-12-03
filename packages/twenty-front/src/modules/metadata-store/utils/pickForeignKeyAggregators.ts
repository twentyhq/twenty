import { type MetadataOneToManyParentEntityKey } from '@/metadata-store/types/MetadataOneToManyParentEntityKey';
import { getMetadataOneToManyRelations } from '@/metadata-store/utils/getMetadataOneToManyRelations';

export const pickForeignKeyAggregators = ({
  parentMetadataEntityKey,
  parent,
}: {
  parentMetadataEntityKey: MetadataOneToManyParentEntityKey;
  parent: object;
}): Record<string, string[]> =>
  Object.fromEntries(
    Object.values(getMetadataOneToManyRelations(parentMetadataEntityKey))
      .map(({ foreignKeyAggregator }) => [
        foreignKeyAggregator,
        (parent as Record<string, unknown>)[foreignKeyAggregator],
      ])
      .filter(([, childIds]) => Array.isArray(childIds)),
  );
