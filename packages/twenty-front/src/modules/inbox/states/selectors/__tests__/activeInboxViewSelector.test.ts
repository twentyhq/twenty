import { createStore } from 'jotai';
import {
  ContextStorePageType,
  StandardObjectNameSingular,
  ViewFilterOperand,
} from 'twenty-shared/types';

import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreEntriesFamilyState } from '@/context-store/states/contextStoreEntriesFamilyState';
import { activeInboxViewSelector } from '@/inbox/states/selectors/activeInboxViewSelector';
import {
  type MetadataEntityKey,
  metadataStoreState,
} from '@/metadata-store/states/metadataStoreState';
import { buildRecordShowParentView } from '@/object-record/record-index/utils/buildRecordShowParentView';

it('uses the originating channel when a thread gains focus, ignoring the last visited view', () => {
  const store = createStore();
  const channelId = '60ad8440-7588-4e8d-9b26-9ffb77d1ad15';
  const objectMetadataItem = {
    id: 'threads',
    nameSingular: StandardObjectNameSingular.InboxThread,
  };
  const objectMetadataId = objectMetadataItem.id;
  const viewId = 'sales';
  const metadata: [MetadataEntityKey, object][] = [
    ['objectMetadataItems', objectMetadataItem],
    [
      'fieldMetadataItems',
      { id: 'channel', name: 'channelId', objectMetadataId },
    ],
    ['views', { id: viewId, objectMetadataId, isActive: true }],
    [
      'viewFilters',
      {
        viewId,
        fieldMetadataId: 'channel',
        operand: ViewFilterOperand.IS,
        value: JSON.stringify([channelId]),
      },
    ],
  ];

  for (const [key, item] of metadata) {
    store.set(metadataStoreState.atomFamily(key), {
      current: [item],
      draft: [],
      status: 'up-to-date',
    });
  }

  const focusedPage = contextStoreEntriesFamilyState.atomFamily(
    MAIN_CONTEXT_STORE_INSTANCE_ID,
  );
  const threadPage = {
    ...store.get(focusedPage),
    currentPageType: ContextStorePageType.Record,
    currentViewId: viewId,
  };

  store.set(focusedPage, threadPage);
  expect(store.get(activeInboxViewSelector.atom)).toBeUndefined();

  store.set(focusedPage, {
    ...threadPage,
    currentViewId: 'personal',
    recordShowParentView: buildRecordShowParentView({
      store,
      objectMetadataItem,
      recordIndexId: 'inbox',
      currentViewId: viewId,
      isSingleView: false,
    }),
  });
  expect(store.get(activeInboxViewSelector.atom)).toEqual({ channelId });
});
