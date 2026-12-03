import { type FullyLoadedOneToManyRelations } from '@/metadata-store/types/FullyLoadedOneToManyRelations';

export const addFullyLoadedParentIds = ({
  fullyLoadedRelations,
  relationName,
  parentIds,
}: {
  fullyLoadedRelations: FullyLoadedOneToManyRelations | undefined;
  relationName: string;
  parentIds: string[];
}): FullyLoadedOneToManyRelations => ({
  ...fullyLoadedRelations,
  [relationName]: [
    ...new Set([...(fullyLoadedRelations?.[relationName] ?? []), ...parentIds]),
  ],
});
