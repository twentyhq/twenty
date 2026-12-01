import { isNonEmptyArray } from '@sniptt/guards';
import { useRef, useState } from 'react';
import { IconInbox } from 'twenty-ui/icon';
import { Loader } from 'twenty-ui/primitives/feedback';
import { Button } from 'twenty-ui/primitives/input';
import { isDefined } from 'twenty-shared/utils';

import { INBOX_FILTERS } from '../../constants/INBOX_FILTERS';
import { useAsyncData } from '../../hooks/useAsyncData';
import { i18n } from '../../shared/i18n';
import { type InboxFilter } from '../../types/InboxFilter';
import { type InboxThread } from '../../types/InboxThread';
import { type InboxThreadAction } from '../../types/InboxThreadAction';
import { type InboxThreadsPage } from '../../types/InboxThreadsPage';
import { getErrorMessage } from '../../utils/getErrorMessage';
import { fetchInboxThreads } from '../../utils/inbox/fetchInboxThreads';
import { getInboxFilterLabel } from '../../utils/inbox/getInboxFilterLabel';
import { getSnoozeUntil } from '../../utils/inbox/getSnoozeUntil';
import { updateInboxThreadState } from '../../utils/inbox/updateInboxThreadState';
import { EmptyState } from '../EmptyState';
import { LoadError } from '../LoadError';
import { InboxThreadRow } from './InboxThreadRow';

type InboxTabProps = {
  frontendUrl: string;
  isAssistantBusy: boolean;
  onOpenThread: (threadId: string) => void;
};

export const InboxTab = ({
  frontendUrl,
  isAssistantBusy,
  onOpenThread,
}: InboxTabProps) => {
  const [filter, setFilter] = useState<InboxFilter>('active');
  const [triagedThreadIds, setTriagedThreadIds] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [morePages, setMorePages] = useState<InboxThreadsPage[]>([]);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const listVersionRef = useRef(0);

  const firstPage = useAsyncData({
    key: filter,
    load: () => fetchInboxThreads({ filter }),
  });

  const lastPage =
    morePages.at(-1) ??
    (firstPage?.status === 'loaded' ? firstPage.data : null);

  // A reload shows the server's current list, so earlier optimistic hides and pages are dropped
  const changeFilter = (nextFilter: InboxFilter) => {
    listVersionRef.current += 1;
    setFilter(nextFilter);
    setTriagedThreadIds([]);
    setMorePages([]);
    setErrorMessage(null);
  };

  const loadMore = async () => {
    if (!isDefined(lastPage?.endCursor)) {
      return;
    }

    const listVersion = listVersionRef.current;

    setIsLoadingMore(true);
    setErrorMessage(null);

    try {
      const page = await fetchInboxThreads({
        filter,
        after: lastPage.endCursor,
      });

      // A page for a filter the person has since left is dropped
      if (listVersion === listVersionRef.current) {
        setMorePages((pages) => [...pages, page]);
      }
    } catch (error) {
      if (listVersion === listVersionRef.current) {
        setErrorMessage(getErrorMessage(error));
      }
    }

    setIsLoadingMore(false);
  };

  const triageThread = async ({
    thread,
    action,
  }: {
    thread: Pick<InboxThread, 'id'>;
    action: InboxThreadAction;
  }) => {
    setErrorMessage(null);
    setTriagedThreadIds((threadIds) => [...threadIds, thread.id]);

    try {
      await updateInboxThreadState({
        threadId: thread.id,
        action,
        snoozedUntil: action === 'SNOOZE' ? getSnoozeUntil() : undefined,
      });
    } catch (error) {
      setTriagedThreadIds((threadIds) =>
        threadIds.filter((threadId) => threadId !== thread.id),
      );
      setErrorMessage(getErrorMessage(error));
    }
  };

  const visibleThreads =
    firstPage?.status === 'loaded'
      ? [firstPage.data, ...morePages]
          .flatMap(({ threads }) => threads)
          .filter(({ id }) => !triagedThreadIds.includes(id))
      : [];

  return (
    <div className="inbox-tab">
      <div
        className="inbox-filters"
        role="group"
        aria-label={i18n._('Inbox filters')}
      >
        {INBOX_FILTERS.map((inboxFilter) => (
          <Button
            key={inboxFilter}
            variant={inboxFilter === filter ? 'solid' : 'outline'}
            size="sm"
            aria-pressed={inboxFilter === filter}
            onClick={() => changeFilter(inboxFilter)}
          >
            {getInboxFilterLabel(inboxFilter)}
          </Button>
        ))}
      </div>
      {isDefined(errorMessage) && (
        <p className="error-message inbox-error" role="alert">
          {errorMessage}
        </p>
      )}
      <div className="tab-scroll">
        {firstPage?.status === 'loading' && (
          <div className="record-page-status" role="status">
            <Loader />
          </div>
        )}
        {firstPage?.status === 'failed' && (
          <LoadError
            errorMessage={firstPage.errorMessage}
            onRetry={firstPage.retry}
          />
        )}
        {firstPage?.status === 'loaded' && !isNonEmptyArray(visibleThreads) && (
          <EmptyState
            icon={<IconInbox />}
            title={i18n._('All caught up')}
            description={i18n._('No conversations in {filterLabel}.', {
              filterLabel: getInboxFilterLabel(filter),
            })}
          />
        )}
        {isNonEmptyArray(visibleThreads) && (
          <ul className="inbox-threads">
            {visibleThreads.map((thread) => (
              <InboxThreadRow
                key={thread.id}
                thread={thread}
                frontendUrl={frontendUrl}
                isDisabled={isAssistantBusy}
                onOpen={({ id }) => onOpenThread(id)}
                onMarkAsDone={(doneThread) =>
                  void triageThread({ thread: doneThread, action: 'ARCHIVE' })
                }
                onSnooze={(snoozedThread) =>
                  void triageThread({ thread: snoozedThread, action: 'SNOOZE' })
                }
              />
            ))}
          </ul>
        )}
        {lastPage?.hasNextPage === true && (
          <div className="inbox-load-more">
            <Button
              variant="outline"
              size="sm"
              disabled={isLoadingMore}
              onClick={() => void loadMore()}
            >
              {isLoadingMore ? i18n._('Loading…') : i18n._('Load more')}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
