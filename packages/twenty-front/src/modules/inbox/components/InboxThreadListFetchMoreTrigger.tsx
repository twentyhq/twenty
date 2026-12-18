import { useLoadInboxThreadList } from '@/inbox/hooks/useLoadInboxThreadList';
import { inboxThreadListFamilyState } from '@/inbox/states/inboxThreadListFamilyState';
import { type InboxThreadListSource } from '@/inbox/types/InboxThreadListSource';
import { getInboxThreadListSourceKey } from '@/inbox/utils/getInboxThreadListSourceKey';
import { FetchMoreTrigger } from '@/ui/utilities/scroll/components/FetchMoreTrigger';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';

type InboxThreadListFetchMoreTriggerProps = {
  source: InboxThreadListSource;
};

export const InboxThreadListFetchMoreTrigger = ({
  source,
}: InboxThreadListFetchMoreTriggerProps) => {
  const inboxThreadList = useAtomFamilyStateValue(
    inboxThreadListFamilyState,
    getInboxThreadListSourceKey(source),
  );
  const { loadInboxThreadList } = useLoadInboxThreadList();

  return (
    <FetchMoreTrigger
      hasNextPage={inboxThreadList?.hasNextPage ?? false}
      onFetchMore={() =>
        void loadInboxThreadList({ source, mode: 'fetch-more' })
      }
    />
  );
};
