import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { type MetadataOneToManyParentEntityKey } from '@/metadata-store/types/MetadataOneToManyParentEntityKey';
import { type MetadataOneToManyRelationName } from '@/metadata-store/types/MetadataOneToManyRelationName';
import { type createStore } from 'jotai';

export const getFullyLoadedOneToManyParentIds = <
  TParentEntityKey extends MetadataOneToManyParentEntityKey,
>({
  store,
  parentMetadataEntityKey,
  relationName,
}: {
  store: ReturnType<typeof createStore>;
  parentMetadataEntityKey: TParentEntityKey;
  relationName: MetadataOneToManyRelationName<TParentEntityKey>;
}): string[] =>
  store.get(metadataStoreState.atomFamily(parentMetadataEntityKey))
    .currentFullyLoadedRelations?.[relationName] ?? [];
