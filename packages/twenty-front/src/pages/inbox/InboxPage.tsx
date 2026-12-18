import { Navigate, useLocation, useParams } from 'react-router-dom';
import { AppPath, StandardObjectNameSingular } from 'twenty-shared/types';
import { getAppPath, isDefined, isValidUuid } from 'twenty-shared/utils';

import { AI_CHAT_NEW_THREAD_PATH_SEGMENT } from '@/ai-chat/constants/AiChatNewThreadPathSegment';
import { AiChatNewThreadPageContent } from '@/ai-chat/instance/components/AiChatNewThreadPageContent';
import { StandardObjectNamePlural } from '@/object-metadata/types/StandardObjectNamePlural';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const InboxPage = () => {
  const { threadId } = useParams();
  const { search, hash, state } = useLocation();
  const isAiChatInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );

  if (isAiChatInboxEnabled && threadId === AI_CHAT_NEW_THREAD_PATH_SEGMENT) {
    return <AiChatNewThreadPageContent />;
  }

  const inboxPath =
    isDefined(threadId) && isValidUuid(threadId)
      ? getAppPath(AppPath.RecordShowPage, {
          objectNameSingular: StandardObjectNameSingular.InboxThread,
          objectRecordId: threadId,
        })
      : getAppPath(AppPath.RecordIndexPage, {
          objectNamePlural: StandardObjectNamePlural.InboxThread,
        });

  const pathname = isAiChatInboxEnabled
    ? inboxPath
    : getAppPath(AppPath.AiChat, { threadId: threadId ?? null });

  return <Navigate replace state={state} to={{ pathname, search, hash }} />;
};
