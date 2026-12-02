import { createStore } from 'jotai';
import { FeatureFlagKey } from 'twenty-shared/types';

import { shouldUseInboxRecordRoutesSelector } from '@/ai-chat/states/selectors/shouldUseInboxRecordRoutesSelector';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';

describe('shouldUseInboxRecordRoutesSelector', () => {
  it.each([
    {
      isAiChatInboxEnabled: true,
      isInboxViewsEnabled: true,
      shouldUseInboxRecordRoutes: true,
    },
    {
      isAiChatInboxEnabled: true,
      isInboxViewsEnabled: false,
      shouldUseInboxRecordRoutes: false,
    },
    {
      isAiChatInboxEnabled: false,
      isInboxViewsEnabled: true,
      shouldUseInboxRecordRoutes: false,
    },
  ])(
    'returns $shouldUseInboxRecordRoutes with inbox $isAiChatInboxEnabled and inbox views $isInboxViewsEnabled',
    ({
      isAiChatInboxEnabled,
      isInboxViewsEnabled,
      shouldUseInboxRecordRoutes,
    }) => {
      const store = createStore();
      store.set(currentWorkspaceState.atom, {
        ...mockCurrentWorkspace,
        featureFlags: [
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

      expect(store.get(shouldUseInboxRecordRoutesSelector.atom)).toBe(
        shouldUseInboxRecordRoutes,
      );
    },
  );
});
