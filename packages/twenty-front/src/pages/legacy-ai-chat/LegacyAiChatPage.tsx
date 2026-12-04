import { useParams } from 'react-router-dom';
import { isDefined, isValidUuid } from 'twenty-shared/utils';
import { useIsMobile } from 'twenty-ui/utilities';

import { ChatCloseButton } from '@/ai-chat/components/ChatCloseButton';
import { NavigatePreservingSearchAndHash } from '@/app/routing/components/NavigatePreservingSearchAndHash';
import { useLegacyAiChatInboxRedirectPath } from '@/legacy-ai-chat/hooks/useLegacyAiChatInboxRedirectPath';
import { ChatNewThreadPageContent } from '@/ai-chat/instance/components/ChatNewThreadPageContent';
import { ChatThreadPageContent } from '@/ai-chat/instance/components/ChatThreadPageContent';

export const LegacyAiChatPage = () => {
  const { threadId } = useParams();
  const isMobile = useIsMobile();
  const inboxRedirectPath = useLegacyAiChatInboxRedirectPath(threadId);

  if (isDefined(inboxRedirectPath)) {
    return <NavigatePreservingSearchAndHash to={inboxRedirectPath} />;
  }

  if (!isDefined(threadId) || !isValidUuid(threadId)) {
    return <ChatNewThreadPageContent />;
  }

  return (
    <ChatThreadPageContent
      threadId={threadId}
      headerActions={isMobile && <ChatCloseButton />}
    />
  );
};
