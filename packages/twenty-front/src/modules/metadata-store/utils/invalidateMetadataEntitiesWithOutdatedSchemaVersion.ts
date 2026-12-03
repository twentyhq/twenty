import {
  ALL_METADATA_ENTITY_KEYS,
  metadataStoreState,
} from '@/metadata-store/states/metadataStoreState';
import { getMetadataStoreSchemaVersion } from '@/metadata-store/utils/getMetadataStoreSchemaVersion';
import { type createStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

// Rows cached by a build that selected other fields keep a matching server hash, so drop the hash to refetch them
export const invalidateMetadataEntitiesWithOutdatedSchemaVersion = (
  store: ReturnType<typeof createStore>,
) => {
  for (const metadataEntityKey of ALL_METADATA_ENTITY_KEYS) {
    const schemaVersion = getMetadataStoreSchemaVersion(metadataEntityKey);
    const entry = store.get(metadataStoreState.atomFamily(metadataEntityKey));

    if (!isDefined(schemaVersion) || entry.schemaVersion === schemaVersion) {
      continue;
    }

    store.set(metadataStoreState.atomFamily(metadataEntityKey), {
      ...entry,
      schemaVersion,
      currentCollectionHash: undefined,
    });
  }
};
