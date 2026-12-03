import { type MetadataOneToManyParentEntityKey } from '@/metadata-store/types/MetadataOneToManyParentEntityKey';
import { getMetadataOneToManyRelations } from '@/metadata-store/utils/getMetadataOneToManyRelations';

export const omitForeignKeyAggregators = <TParent extends object>({
  parentMetadataEntityKey,
  parent,
}: {
  parentMetadataEntityKey: MetadataOneToManyParentEntityKey;
  parent: TParent;
}): TParent => {
  const parentWithoutForeignKeyAggregators = {
    ...parent,
  } as Record<string, unknown>;

  for (const { foreignKeyAggregator } of Object.values(
    getMetadataOneToManyRelations(parentMetadataEntityKey),
  )) {
    delete parentWithoutForeignKeyAggregators[foreignKeyAggregator];
  }

  return parentWithoutForeignKeyAggregators as TParent;
};
