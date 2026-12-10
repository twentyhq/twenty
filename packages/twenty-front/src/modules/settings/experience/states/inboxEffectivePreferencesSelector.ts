import {
  getEffectiveInboxPreferences,
  type InboxEffectivePreferences,
} from 'twenty-shared/ai';

import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const inboxEffectivePreferencesSelector =
  createAtomSelector<InboxEffectivePreferences>({
    key: 'inboxEffectivePreferencesSelector',
    get: ({ get }) =>
      getEffectiveInboxPreferences({
        preferences:
          get(currentUserWorkspaceState)?.inboxAttentionPreferences ?? {},
        channelId: null,
      }),
  });
