import {
  ALL_METADATA_ENTITY_KEYS,
  metadataStoreState,
} from '@/metadata-store/states/metadataStoreState';
import { getMetadataEntitySchemaVersion } from '@/metadata-store/utils/getMetadataEntitySchemaVersion';
import { type createStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

export const invalidateMetadataEntitiesWithOutdatedSchemaVersion = (
  store: ReturnType<typeof createStore>,
) => {
  for (const metadataEntityKey of ALL_METADATA_ENTITY_KEYS) {
    const schemaVersion = getMetadataEntitySchemaVersion(metadataEntityKey);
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
