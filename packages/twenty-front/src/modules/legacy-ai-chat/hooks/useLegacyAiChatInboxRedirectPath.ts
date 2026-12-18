import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined, isValidUuid } from 'twenty-shared/utils';

import { AI_CHAT_NEW_THREAD_PATH_SEGMENT } from '@/ai-chat/constants/AiChatNewThreadPathSegment';
import { getInboxRedirectPath } from '@/inbox/utils/getInboxRedirectPath';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const useLegacyAiChatInboxRedirectPath = (
  urlThreadId: string | undefined,
) => {
  const isAiChatInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );

  if (!isAiChatInboxEnabled) {
    return null;
  }

  if (isDefined(urlThreadId) && isValidUuid(urlThreadId)) {
    return getInboxRedirectPath({
      threadId: urlThreadId,
      isAiChatInboxEnabled,
    });
  }

  return getAppPath(AppPath.AiChatInbox, {
    threadId: AI_CHAT_NEW_THREAD_PATH_SEGMENT,
  });
};
