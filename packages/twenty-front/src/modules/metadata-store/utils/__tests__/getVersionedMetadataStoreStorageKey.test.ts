import { getMetadataStoreSchemaVersion } from '@/metadata-store/utils/getMetadataStoreSchemaVersion';
import { getVersionedMetadataStoreStorageKey } from '@/metadata-store/utils/getVersionedMetadataStoreStorageKey';

describe('getVersionedMetadataStoreStorageKey', () => {
  it('suffixes an entity loaded by known queries with its schema version', () => {
    const schemaVersion = getMetadataStoreSchemaVersion('views');

    expect(
      getVersionedMetadataStoreStorageKey('metadataStoreState__views'),
    ).toBe(`metadataStoreState__views__${schemaVersion}`);
  });

  it('maps a key stored under an older schema version to the current one', () => {
    const versionedKey = getVersionedMetadataStoreStorageKey(
      'metadataStoreState__views__previous',
    );

    expect(versionedKey).not.toBe('metadataStoreState__views__previous');
    expect(getVersionedMetadataStoreStorageKey(versionedKey)).toBe(
      versionedKey,
    );
  });

  it('keeps the key of an entity without known queries', () => {
    expect(
      getVersionedMetadataStoreStorageKey('metadataStoreState__webhooks'),
    ).toBe('metadataStoreState__webhooks');
  });
});
