import { type createStore } from 'jotai';

import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { getTestObjectMetadataItemsWithChat } from '~/testing/utils/getTestObjectMetadataItemsWithChat';
import { setTestObjectMetadataItemsInMetadataStore } from '~/testing/utils/setTestObjectMetadataItemsInMetadataStore';

export const addTestChatObjectMetadataItems = (
  store: ReturnType<typeof createStore>,
) => {
  setTestObjectMetadataItemsInMetadataStore(
    store,
    getTestObjectMetadataItemsWithChat(
      store.get(objectMetadataItemsSelector.atom),
    ),
  );
};
