import { isDefined, isValidUuid } from 'twenty-shared/utils';

import { getAiChatPagePath } from '@/ai-chat/utils/getAiChatPagePath';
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

  return getAiChatPagePath({
    isInbox: true,
    threadId:
      isDefined(urlThreadId) && isValidUuid(urlThreadId) ? urlThreadId : null,
  });
};
