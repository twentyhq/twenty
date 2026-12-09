import { type InboxPreferenceScope } from 'twenty-shared/ai';

import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const inboxMemberPreferencesSelector =
  createAtomSelector<InboxPreferenceScope>({
    key: 'inboxMemberPreferencesSelector',
    get: ({ get }) =>
      get(currentUserWorkspaceState)?.inboxAttentionPreferences?.member ?? {},
  });
