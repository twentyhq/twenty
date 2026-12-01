import { useLingui } from '@lingui/react/macro';
import { IconButton } from 'twenty-ui/components/input';
import { IconChevronLeft, IconX } from 'twenty-ui/icon';
import { useIsMobile } from 'twenty-ui/utilities';

import { AI_CHAT_NEW_THREAD_PATH_SEGMENT } from '@/ai-chat/constants/AiChatNewThreadPathSegment';
import { AiChatNewThreadPageContent } from '@/ai-chat/instance/components/AiChatNewThreadPageContent';
import { InboxThreadPageContent } from '@/inbox/components/InboxThreadPageContent';
import { useNavigateToInboxThread } from '@/inbox/hooks/useNavigateToInboxThread';
import { RecordSplitViewListToggle } from '@/object-record/record-split-view/components/RecordSplitViewListToggle';

type InboxThreadRecordPageProps = {
  threadId: string;
};

export const InboxThreadRecordPage = ({
  threadId,
}: InboxThreadRecordPageProps) => {
  const { t } = useLingui();
  const isMobile = useIsMobile();
  const { navigateToInboxThread } = useNavigateToInboxThread();

  const closeButton = (
    <IconButton
      size="sm"
      variant="outline"
      onClick={() => navigateToInboxThread({ threadId: null })}
      aria-label={isMobile ? t`Back to inbox` : t`Close`}
    >
      {isMobile ? <IconChevronLeft /> : <IconX />}
    </IconButton>
  );

  if (threadId === AI_CHAT_NEW_THREAD_PATH_SEGMENT) {
    return (
      <AiChatNewThreadPageContent
        headerIcon={<RecordSplitViewListToggle />}
        headerActions={isMobile ? closeButton : undefined}
      />
    );
  }

  return (
    <InboxThreadPageContent threadId={threadId} headerActions={closeButton} />
  );
};
