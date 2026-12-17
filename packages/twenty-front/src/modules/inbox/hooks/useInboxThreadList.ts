import { isDefined } from 'twenty-shared/utils';

import { inboxThreadListFamilyState } from '@/inbox/states/inboxThreadListFamilyState';
import { inboxVisibleRecentThreadsSelector } from '@/inbox/states/selectors/inboxVisibleRecentThreadsSelector';
import { type InboxThreadListSource } from '@/inbox/types/InboxThreadListSource';
import { getInboxThreadListSourceKey } from '@/inbox/utils/getInboxThreadListSourceKey';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';

export const useInboxThreadList = (source: InboxThreadListSource) => {
  const inboxVisibleRecentThreads = useAtomStateValue(
    inboxVisibleRecentThreadsSelector,
  );
  const inboxThreadList = useAtomFamilyStateValue(
    inboxThreadListFamilyState,
    getInboxThreadListSourceKey(source),
  );

  return {
    threads: inboxVisibleRecentThreads,
    inboxThreadList,
    isLoading: !isDefined(inboxThreadList),
  };
};
