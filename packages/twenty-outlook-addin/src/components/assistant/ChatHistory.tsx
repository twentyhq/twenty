import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { IconHistory } from 'twenty-ui/icon';
import { Loader } from 'twenty-ui/primitives/feedback';
import { Button } from 'twenty-ui/primitives/input';
import { isDefined } from 'twenty-shared/utils';

import { usePagedThreads } from '../../hooks/usePagedThreads';
import { i18n } from '../../shared/i18n';
import { formatRelativeTime } from '../../utils/formatAddedDate';
import { fetchAddinChats } from '../../utils/agent-chat/fetchAddinChats';
import { getInboxThreadPreview } from '../../utils/inbox/getInboxThreadPreview';
import { EmptyState } from '../EmptyState';
import { LoadError } from '../LoadError';
import { InboxThreadText } from '../inbox/InboxThreadText';

type ChatHistoryProps = {
  isDisabled: boolean;
  onOpenConversation: (threadId: string) => void;
};

export const ChatHistory = ({
  isDisabled,
  onOpenConversation,
}: ChatHistoryProps) => {
  const {
    firstPage,
    threads,
    hasNextPage,
    isLoadingMore,
    loadMore,
    loadMoreErrorMessage,
  } = usePagedThreads({
    key: 'addin-chats',
    loadPage: (after) => fetchAddinChats({ after }),
  });

  return (
    <section className="chat-history" aria-label={i18n._('Chat history')}>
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
      {firstPage?.status === 'loaded' && !isNonEmptyArray(threads) && (
        <EmptyState
          icon={<IconHistory />}
          title={i18n._('No chats yet')}
          description={i18n._(
            'Your conversations with the assistant show here.',
          )}
        />
      )}
      {isNonEmptyArray(threads) && (
        <ul className="inbox-threads">
          {threads.map((thread) => (
            <li key={thread.id} className="inbox-thread">
              <button
                type="button"
                className="inbox-thread-main"
                disabled={isDisabled}
                onClick={() => onOpenConversation(thread.id)}
              >
                <InboxThreadText
                  title={thread.title ?? i18n._('Untitled chat')}
                  preview={
                    isNonEmptyString(thread.subject)
                      ? i18n._('About: {subject}', { subject: thread.subject })
                      : getInboxThreadPreview(thread.lastMessageText)
                  }
                  lastActivity={
                    isDefined(thread.lastActivityAt)
                      ? formatRelativeTime({ timestamp: thread.lastActivityAt })
                      : null
                  }
                />
              </button>
            </li>
          ))}
        </ul>
      )}
      {isDefined(loadMoreErrorMessage) && (
        <p className="error-message inbox-error" role="alert">
          {loadMoreErrorMessage}
        </p>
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
    </section>
  );
};
