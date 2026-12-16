import { type InboxPreferenceScope } from 'twenty-shared/ai';

import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const pendingInboxMemberPreferencesState =
  createAtomState<InboxPreferenceScope | null>({
    key: 'pendingInboxMemberPreferencesState',
    defaultValue: null,
  });
