import { isDefined } from 'twenty-shared/utils';

import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { activeInboxViewScopeComponentSelector } from '@/inbox/states/selectors/activeInboxViewScopeComponentSelector';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const inboxListPaneViewScopeSelector = createAtomSelector({
  key: 'inboxListPaneViewScopeSelector',
  get: ({ get }) =>
    [MAIN_CONTEXT_STORE_INSTANCE_ID, 'first', 'second']
      .map((instanceId) =>
        get(activeInboxViewScopeComponentSelector, { instanceId }),
      )
      .find(isDefined),
});
