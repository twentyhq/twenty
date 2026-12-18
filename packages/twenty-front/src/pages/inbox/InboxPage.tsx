import { Navigate, useLocation, useParams } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { AiChatNewThreadPageContent } from '@/ai-chat/instance/components/AiChatNewThreadPageContent';
import { useInboxRedirectPath } from '@/inbox/hooks/useInboxRedirectPath';

export const InboxPage = () => {
  const { threadId } = useParams();
  const { search, hash, state } = useLocation();
  const pathname = useInboxRedirectPath(threadId);

  if (!isDefined(pathname)) {
    return <AiChatNewThreadPageContent />;
  }

  return <Navigate replace state={state} to={{ pathname, search, hash }} />;
};
