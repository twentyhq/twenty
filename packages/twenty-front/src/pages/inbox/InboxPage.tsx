import { Navigate, useLocation, useParams } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { AiChatNewThreadPageContent } from '@/ai-chat/instance/components/AiChatNewThreadPageContent';
import { getInboxRedirectPath } from '@/inbox/utils/getInboxRedirectPath';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const InboxPage = () => {
  const { threadId } = useParams();
  const { search, hash, state } = useLocation();
  const isAiChatInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );
  const pathname = getInboxRedirectPath({ threadId, isAiChatInboxEnabled });

  if (!isDefined(pathname)) {
    return <AiChatNewThreadPageContent />;
  }

  return <Navigate replace state={state} to={{ pathname, search, hash }} />;
};
