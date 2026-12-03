import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { getMetadataStoreSchemaVersion } from '@/metadata-store/utils/getMetadataStoreSchemaVersion';
import { invalidateMetadataEntitiesWithOutdatedSchemaVersion } from '@/metadata-store/utils/invalidateMetadataEntitiesWithOutdatedSchemaVersion';
import { createStore } from 'jotai';

describe('invalidateMetadataEntitiesWithOutdatedSchemaVersion', () => {
  it('drops the collection hash of rows cached with another schema version and keeps the rows', () => {
    const store = createStore();
    const navigationMenuItems = [{ id: 'navigation-menu-item-1' }];

    store.set(metadataStoreState.atomFamily('navigationMenuItems'), {
      current: navigationMenuItems,
      draft: [],
      status: 'up-to-date',
      currentCollectionHash: 'server-hash',
      schemaVersion: 'previous-build-version',
    });

    invalidateMetadataEntitiesWithOutdatedSchemaVersion(store);

    expect(
      store.get(metadataStoreState.atomFamily('navigationMenuItems')),
    ).toEqual({
      current: navigationMenuItems,
      draft: [],
      status: 'up-to-date',
      currentCollectionHash: undefined,
      schemaVersion: getMetadataStoreSchemaVersion('navigationMenuItems'),
    });
  });

  it('keeps the collection hash of rows cached with the current schema version', () => {
    const store = createStore();

    store.set(metadataStoreState.atomFamily('commandMenuItems'), {
      current: [],
      draft: [],
      status: 'up-to-date',
      currentCollectionHash: 'server-hash',
      schemaVersion: getMetadataStoreSchemaVersion('commandMenuItems'),
    });

    invalidateMetadataEntitiesWithOutdatedSchemaVersion(store);

    expect(
      store.get(metadataStoreState.atomFamily('commandMenuItems'))
        .currentCollectionHash,
    ).toBe('server-hash');
  });
});
