import { createStore } from 'jotai';

import { allowRequestsToTwentyIconsState } from '@/client-config/states/allowRequestsToTwentyIcons';
import { recordChipGeneratorsSelector } from '@/object-metadata/states/recordChipGeneratorsSelector';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';
import { setTestObjectMetadataItemsInMetadataStore } from '~/testing/utils/setTestObjectMetadataItemsInMetadataStore';

const createStoreWithObjectMetadataItems = () => {
  const store = createStore();

  setTestObjectMetadataItemsInMetadataStore(
    store,
    getTestEnrichedObjectMetadataItemsMock(),
  );

  return store;
};

describe('recordChipGeneratorsSelector', () => {
  it('should keep the same generators while metadata and the icons setting do not change', () => {
    const store = createStoreWithObjectMetadataItems();

    const recordChipGenerators = store.get(recordChipGeneratorsSelector.atom);

    expect(
      recordChipGenerators.identifierChipGeneratorPerObject.company,
    ).toBeDefined();
    expect(store.get(recordChipGeneratorsSelector.atom)).toBe(
      recordChipGenerators,
    );
  });

  it('should compute new generators when the icons setting changes', () => {
    const store = createStoreWithObjectMetadataItems();

    const recordChipGenerators = store.get(recordChipGeneratorsSelector.atom);

    store.set(allowRequestsToTwentyIconsState.atom, false);

    expect(store.get(recordChipGeneratorsSelector.atom)).not.toBe(
      recordChipGenerators,
    );
  });
});
