import { IconButton } from 'twenty-ui/components/input';
import { IconCheck, IconExternalLink, IconZzz } from 'twenty-ui/icon';
import { isDefined } from 'twenty-shared/utils';

import { i18n } from '../../shared/i18n';
import { type InboxThread } from '../../types/InboxThread';
import { formatRelativeTime } from '../../utils/formatAddedDate';
import { getInboxThreadPreview } from '../../utils/inbox/getInboxThreadPreview';
import { getInboxThreadUrl } from '../../utils/inbox/getInboxThreadUrl';
import { InboxThreadText } from './InboxThreadText';

type InboxThreadRowProps = {
  thread: InboxThread;
  frontendUrl: string;
  onOpen: (thread: InboxThread) => void;
  onMarkAsDone: (thread: InboxThread) => void;
  onSnooze: (thread: InboxThread) => void;
};

export const InboxThreadRow = ({
  thread,
  frontendUrl,
  onOpen,
  onMarkAsDone,
  onSnooze,
}: InboxThreadRowProps) => {
  const title = thread.title ?? i18n._('Untitled chat');
  const preview = getInboxThreadPreview(thread.lastMessageText);
  const lastActivity = isDefined(thread.lastActivityAt)
    ? formatRelativeTime({ timestamp: thread.lastActivityAt })
    : null;

  return (
    <li className="inbox-thread">
      {/* Direct messages are between people, so they open in Twenty rather than in the assistant */}
      {thread.isDirectMessage ? (
        <a
          className="inbox-thread-main"
          href={getInboxThreadUrl({ frontendUrl, threadId: thread.id })}
          target="_blank"
          rel="noreferrer"
        >
          <InboxThreadText
            title={title}
            preview={preview}
            lastActivity={lastActivity}
          />
          <IconExternalLink size={14} className="record-row-chevron" />
        </a>
      ) : (
        <button
          type="button"
          className="inbox-thread-main"
          onClick={() => onOpen(thread)}
        >
          <InboxThreadText
            title={title}
            preview={preview}
            lastActivity={lastActivity}
          />
        </button>
      )}
      <div className="inbox-thread-actions">
        <IconButton
          variant="ghost"
          size="sm"
          aria-label={i18n._('Snooze until tomorrow: {title}', { title })}
          tooltip={i18n._('Snooze until tomorrow')}
          onClick={() => onSnooze(thread)}
        >
          <IconZzz />
        </IconButton>
        <IconButton
          variant="ghost"
          size="sm"
          aria-label={i18n._('Mark as done: {title}', { title })}
          tooltip={i18n._('Mark as done')}
          onClick={() => onMarkAsDone(thread)}
        >
          <IconCheck />
        </IconButton>
      </div>
    </li>
  );
};
