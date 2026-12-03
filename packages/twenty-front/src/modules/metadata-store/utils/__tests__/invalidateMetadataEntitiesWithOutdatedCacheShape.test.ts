import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { getMetadataEntityCacheShape } from '@/metadata-store/utils/getMetadataEntityCacheShape';
import { invalidateMetadataEntitiesWithOutdatedCacheShape } from '@/metadata-store/utils/invalidateMetadataEntitiesWithOutdatedCacheShape';
import { createStore } from 'jotai';

describe('invalidateMetadataEntitiesWithOutdatedCacheShape', () => {
  it('drops the collection hash of rows cached with another shape and keeps the rows', () => {
    const store = createStore();
    const navigationMenuItems = [{ id: 'navigation-menu-item-1' }];

    store.set(metadataStoreState.atomFamily('navigationMenuItems'), {
      current: navigationMenuItems,
      draft: [],
      status: 'up-to-date',
      currentCollectionHash: 'server-hash',
      cacheShape: 'previous-build-shape',
    });

    invalidateMetadataEntitiesWithOutdatedCacheShape(store);

    expect(
      store.get(metadataStoreState.atomFamily('navigationMenuItems')),
    ).toEqual({
      current: navigationMenuItems,
      draft: [],
      status: 'up-to-date',
      currentCollectionHash: undefined,
      cacheShape: getMetadataEntityCacheShape('navigationMenuItems'),
    });
  });

  it('keeps the collection hash of rows cached with the current shape', () => {
    const store = createStore();

    store.set(metadataStoreState.atomFamily('commandMenuItems'), {
      current: [],
      draft: [],
      status: 'up-to-date',
      currentCollectionHash: 'server-hash',
      cacheShape: getMetadataEntityCacheShape('commandMenuItems'),
    });

    invalidateMetadataEntitiesWithOutdatedCacheShape(store);

    expect(
      store.get(metadataStoreState.atomFamily('commandMenuItems'))
        .currentCollectionHash,
    ).toBe('server-hash');
  });
});
