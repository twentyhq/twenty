import { createStore } from 'jotai';
import { FeatureFlagKey } from 'twenty-shared/types';

import { inboxRecordRouteObjectNamesSelector } from '@/ai-chat/states/selectors/inboxRecordRouteObjectNamesSelector';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';
import { addTestChatObjectMetadataItems } from '~/testing/utils/addTestChatObjectMetadataItems';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';
import { setTestObjectMetadataItemsInMetadataStore } from '~/testing/utils/setTestObjectMetadataItemsInMetadataStore';

const buildStore = ({
  isAiChatInboxEnabled,
  isInboxViewsEnabled,
  hasThreadObject,
}: {
  isAiChatInboxEnabled: boolean;
  isInboxViewsEnabled: boolean;
  hasThreadObject: boolean;
}) => {
  const store = createStore();

  store.set(currentWorkspaceState.atom, {
    ...mockCurrentWorkspace,
    featureFlags: [
      ...mockCurrentWorkspace.featureFlags,
      {
        key: FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
        value: isAiChatInboxEnabled,
      },
      {
        key: FeatureFlagKey.IS_INBOX_VIEWS_ENABLED,
        value: isInboxViewsEnabled,
      },
    ],
  });
  setTestObjectMetadataItemsInMetadataStore(
    store,
    getTestEnrichedObjectMetadataItemsMock(),
  );

  if (hasThreadObject) {
    addTestChatObjectMetadataItems(store);
  }

  return store;
};

describe('inboxRecordRouteObjectNamesSelector', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('returns the thread object names when both inbox flags are on', () => {
    const store = buildStore({
      isAiChatInboxEnabled: true,
      isInboxViewsEnabled: true,
      hasThreadObject: true,
    });

    expect(store.get(inboxRecordRouteObjectNamesSelector.atom)).toEqual({
      nameSingular: 'inboxThread',
      namePlural: 'inboxThreads',
    });
  });

  it.each([
    {
      title: 'the inbox views flag is off',
      isAiChatInboxEnabled: true,
      isInboxViewsEnabled: false,
      hasThreadObject: true,
    },
    {
      title: 'the inbox flag is off',
      isAiChatInboxEnabled: false,
      isInboxViewsEnabled: true,
      hasThreadObject: true,
    },
    {
      title: 'the thread object is not loaded',
      isAiChatInboxEnabled: true,
      isInboxViewsEnabled: true,
      hasThreadObject: false,
    },
  ])(
    'returns null when $title',
    ({ isAiChatInboxEnabled, isInboxViewsEnabled, hasThreadObject }) => {
      const store = buildStore({
        isAiChatInboxEnabled,
        isInboxViewsEnabled,
        hasThreadObject,
      });

      expect(store.get(inboxRecordRouteObjectNamesSelector.atom)).toBeNull();
    },
  );
});
