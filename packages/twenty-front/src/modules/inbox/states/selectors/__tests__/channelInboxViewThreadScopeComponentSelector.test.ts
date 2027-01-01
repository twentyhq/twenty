import { createStore } from 'jotai';
import { ContextStorePageType, ViewPresetFilter } from 'twenty-shared/types';

import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreEntriesFamilyState } from '@/context-store/states/contextStoreEntriesFamilyState';
import { channelInboxViewThreadScopeComponentSelector } from '@/inbox/states/selectors/channelInboxViewThreadScopeComponentSelector';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';

const setUpStore = ({
  pageType,
  presetFilter,
}: {
  pageType: ContextStorePageType;
  presetFilter: ViewPresetFilter;
}) => {
  const store = createStore();
  const viewId = 'support';

  store.set(metadataStoreState.atomFamily('views'), {
    current: [
      { id: viewId, objectMetadataId: 'threads', isActive: true, presetFilter },
    ],
    draft: [],
    status: 'up-to-date',
  });

  const page = contextStoreEntriesFamilyState.atomFamily(
    MAIN_CONTEXT_STORE_INSTANCE_ID,
  );

  store.set(page, {
    ...store.get(page),
    currentPageType: pageType,
    currentViewId: viewId,
  });

  return store.get(
    channelInboxViewThreadScopeComponentSelector.selectorFamily({
      instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID,
    }),
  );
};

describe('channelInboxViewThreadScopeComponentSelector', () => {
  it('reads the thread scope from a channel view preset', () => {
    expect(
      setUpStore({
        pageType: ContextStorePageType.Index,
        presetFilter: ViewPresetFilter.INBOX_CHANNEL_DONE,
      }),
    ).toBe('ARCHIVED');
  });

  it('leaves personal views and record pages on the personal status', () => {
    expect(
      setUpStore({
        pageType: ContextStorePageType.Index,
        presetFilter: ViewPresetFilter.INBOX_DONE,
      }),
    ).toBeNull();
    expect(
      setUpStore({
        pageType: ContextStorePageType.Record,
        presetFilter: ViewPresetFilter.INBOX_CHANNEL_DONE,
      }),
    ).toBeNull();
  });
});
