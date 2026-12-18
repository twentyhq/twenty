import { AppPath, StandardObjectNameSingular } from 'twenty-shared/types';
import { getAppPath, isDefined, isValidUuid } from 'twenty-shared/utils';

import { AI_CHAT_NEW_THREAD_PATH_SEGMENT } from '@/ai-chat/constants/AiChatNewThreadPathSegment';
import { StandardObjectNamePlural } from '@/object-metadata/types/StandardObjectNamePlural';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const useInboxRedirectPath = (threadId: string | undefined) => {
  const isAiChatInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );

  if (!isAiChatInboxEnabled) {
    return getAppPath(AppPath.AiChat, { threadId: threadId ?? null });
  }

  if (threadId === AI_CHAT_NEW_THREAD_PATH_SEGMENT) {
    return null;
  }

  if (isDefined(threadId) && isValidUuid(threadId)) {
    return getAppPath(AppPath.RecordShowPage, {
      objectNameSingular: StandardObjectNameSingular.InboxThread,
      objectRecordId: threadId,
    });
  }

  return getAppPath(AppPath.RecordIndexPage, {
    objectNamePlural: StandardObjectNamePlural.InboxThread,
  });
};
