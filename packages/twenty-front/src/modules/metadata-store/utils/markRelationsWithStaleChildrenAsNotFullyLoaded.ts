import { METADATA_ONE_TO_MANY_RELATIONS } from '@/metadata-store/constants/MetadataOneToManyRelations';
import {
  metadataStoreState,
  type MetadataEntityKey,
} from '@/metadata-store/states/metadataStoreState';
import { type MetadataOneToManyParentEntityKey } from '@/metadata-store/types/MetadataOneToManyParentEntityKey';
import { getMetadataOneToManyRelations } from '@/metadata-store/utils/getMetadataOneToManyRelations';
import { type createStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

export const markRelationsWithStaleChildrenAsNotFullyLoaded = ({
  store,
  staleEntityKeys,
}: {
  store: ReturnType<typeof createStore>;
  staleEntityKeys: MetadataEntityKey[];
}) => {
  for (const parentMetadataEntityKey of Object.keys(
    METADATA_ONE_TO_MANY_RELATIONS,
  ) as MetadataOneToManyParentEntityKey[]) {
    const staleFullyLoadedKeys = Object.values(
      getMetadataOneToManyRelations(parentMetadataEntityKey),
    )
      .filter(({ childMetadataEntityKey }) =>
        staleEntityKeys.includes(childMetadataEntityKey),
      )
      .map(({ fullyLoadedKey }) => fullyLoadedKey)
      .filter(isDefined);

    if (staleFullyLoadedKeys.length === 0) {
      continue;
    }

    const markAsNotFullyLoaded = (parents: object[]) =>
      parents.map((parent) => ({
        ...parent,
        ...Object.fromEntries(
          staleFullyLoadedKeys.map((fullyLoadedKey) => [fullyLoadedKey, false]),
        ),
      }));

    store.set(
      metadataStoreState.atomFamily(parentMetadataEntityKey),
      (previousEntry) => ({
        ...previousEntry,
        current: markAsNotFullyLoaded(previousEntry.current),
        draft: markAsNotFullyLoaded(previousEntry.draft),
      }),
    );
  }
};
