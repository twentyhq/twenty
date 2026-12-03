import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { type MetadataOneToManyParentEntityKey } from '@/metadata-store/types/MetadataOneToManyParentEntityKey';
import { type MetadataOneToManyRelationName } from '@/metadata-store/types/MetadataOneToManyRelationName';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';

const EMPTY_PARENT_IDS: string[] = [];

type FullyLoadedOneToManyParentIdsFamilyKey = {
  [TParentEntityKey in MetadataOneToManyParentEntityKey]: {
    parentMetadataEntityKey: TParentEntityKey;
    relationName: MetadataOneToManyRelationName<TParentEntityKey>;
  };
}[MetadataOneToManyParentEntityKey];

export const fullyLoadedOneToManyParentIdsFamilySelector =
  createAtomFamilySelector<string[], FullyLoadedOneToManyParentIdsFamilyKey>({
    key: 'fullyLoadedOneToManyParentIdsFamilySelector',
    get:
      ({ parentMetadataEntityKey, relationName }) =>
      ({ get }) =>
        get(metadataStoreState, parentMetadataEntityKey)
          .currentFullyLoadedRelations?.[relationName] ?? EMPTY_PARENT_IDS,
  });
