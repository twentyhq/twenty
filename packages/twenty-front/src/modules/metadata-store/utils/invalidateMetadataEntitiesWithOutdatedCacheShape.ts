import {
  ALL_METADATA_ENTITY_KEYS,
  metadataStoreState,
} from '@/metadata-store/states/metadataStoreState';
import { getMetadataEntityCacheShape } from '@/metadata-store/utils/getMetadataEntityCacheShape';
import { type createStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

// Rows cached by a build that selected other fields keep a matching server hash, so drop the hash to refetch them.
export const invalidateMetadataEntitiesWithOutdatedCacheShape = (
  store: ReturnType<typeof createStore>,
) => {
  for (const metadataEntityKey of ALL_METADATA_ENTITY_KEYS) {
    const cacheShape = getMetadataEntityCacheShape(metadataEntityKey);
    const entry = store.get(metadataStoreState.atomFamily(metadataEntityKey));

    if (!isDefined(cacheShape) || entry.cacheShape === cacheShape) {
      continue;
    }

    store.set(metadataStoreState.atomFamily(metadataEntityKey), {
      ...entry,
      cacheShape,
      currentCollectionHash: undefined,
    });
  }
};
