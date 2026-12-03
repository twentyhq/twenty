import { METADATA_STORE_KEY_PREFIX } from '@/metadata-store/constants/MetadataStoreKeyPrefix';
import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { getMetadataStoreSchemaVersion } from '@/metadata-store/utils/getMetadataStoreSchemaVersion';
import { isDefined } from 'twenty-shared/utils';

export const getVersionedMetadataStoreStorageKey = (
  storageKey: string,
): string => {
  if (!storageKey.startsWith(METADATA_STORE_KEY_PREFIX)) {
    return storageKey;
  }

  const [metadataEntityKey] = storageKey
    .slice(METADATA_STORE_KEY_PREFIX.length)
    .split('__');
  const schemaVersion = getMetadataStoreSchemaVersion(
    metadataEntityKey as MetadataEntityKey,
  );

  return isDefined(schemaVersion)
    ? `${METADATA_STORE_KEY_PREFIX}${metadataEntityKey}__${schemaVersion}`
    : `${METADATA_STORE_KEY_PREFIX}${metadataEntityKey}`;
};
