import { isNonEmptyArray } from '@sniptt/guards';
import { useState } from 'react';
import { IconInbox } from 'twenty-ui/icon';
import { Loader } from 'twenty-ui/primitives/feedback';
import { Button } from 'twenty-ui/primitives/input';
import { isDefined } from 'twenty-shared/utils';

import { INBOX_FILTERS } from '../../constants/INBOX_FILTERS';
import { usePagedThreads } from '../../hooks/usePagedThreads';
import { i18n } from '../../shared/i18n';
import { type InboxFilter } from '../../types/InboxFilter';
import { type InboxThread } from '../../types/InboxThread';
import { type InboxThreadAction } from '../../types/InboxThreadAction';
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
  onOpenThread: (thread: InboxThread) => void;
};

export const InboxTab = ({
  frontendUrl,
  isAssistantBusy,
  onOpenThread,
}: InboxTabProps) => {
  const [filter, setFilter] = useState<InboxFilter>('active');
  const [triagedThreadIds, setTriagedThreadIds] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const {
    firstPage,
    threads,
    hasNextPage,
    isLoadingMore,
    loadMore,
    loadMoreErrorMessage,
  } = usePagedThreads({
    key: filter,
    loadPage: (after) => fetchInboxThreads({ filter, after }),
  });

  const changeFilter = (nextFilter: InboxFilter) => {
    setFilter(nextFilter);
    setTriagedThreadIds([]);
    setErrorMessage(null);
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

  const visibleThreads = threads.filter(
    ({ id }) => !triagedThreadIds.includes(id),
  );
  const shownErrorMessage = errorMessage ?? loadMoreErrorMessage;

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
      {isDefined(shownErrorMessage) && (
        <p className="error-message inbox-error" role="alert">
          {shownErrorMessage}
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
                onOpen={onOpenThread}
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
        {hasNextPage && (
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
