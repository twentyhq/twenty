import { type FullyLoadedOneToManyRelations } from '@/metadata-store/types/FullyLoadedOneToManyRelations';

export const filterFullyLoadedParentIds = ({
  fullyLoadedRelations,
  isKept,
}: {
  fullyLoadedRelations: FullyLoadedOneToManyRelations | undefined;
  isKept: ({
    relationName,
    parentId,
  }: {
    relationName: string;
    parentId: string;
  }) => boolean;
}): FullyLoadedOneToManyRelations =>
  Object.fromEntries(
    Object.entries(fullyLoadedRelations ?? {}).map(
      ([relationName, parentIds = []]) => [
        relationName,
        parentIds.filter((parentId) => isKept({ relationName, parentId })),
      ],
    ),
  );
