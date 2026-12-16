import { type Store } from 'jotai/vanilla/store';
import { StandardObjectNameSingular } from 'twenty-shared/types';

import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { setTestObjectMetadataItemsInMetadataStore } from '~/testing/utils/setTestObjectMetadataItemsInMetadataStore';

export const setInboxThreadMetadata = (store: Store) => {
  setTestObjectMetadataItemsInMetadataStore(store, [
    {
      ...getMockObjectMetadataItemOrThrow(StandardObjectNameSingular.Note),
      nameSingular: StandardObjectNameSingular.InboxThread,
      namePlural: 'inboxThreads',
    },
  ]);
};
