import { isNonEmptyArray } from '@sniptt/guards';
import { useState } from 'react';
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

  const threads = useAsyncData({
    key: filter,
    load: () => fetchInboxThreads(filter),
  });

  const triageThread = async ({
    thread,
    action,
  }: {
    thread: InboxThread;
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
    threads?.status === 'loaded'
      ? threads.data.filter(({ id }) => !triagedThreadIds.includes(id))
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
            onClick={() => setFilter(inboxFilter)}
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
        {threads?.status === 'loading' && (
          <div className="record-page-status" role="status">
            <Loader />
          </div>
        )}
        {threads?.status === 'failed' && (
          <LoadError
            errorMessage={threads.errorMessage}
            onRetry={threads.retry}
          />
        )}
        {threads?.status === 'loaded' && !isNonEmptyArray(visibleThreads) && (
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
      </div>
    </div>
  );
};
