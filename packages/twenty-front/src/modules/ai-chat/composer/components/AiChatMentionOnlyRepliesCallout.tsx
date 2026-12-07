import { useLingui } from '@lingui/react/macro';
import { Callout } from 'twenty-ui/components/feedback';

import { isJevAvailableInWorkspaceSelector } from '@/ai/states/selectors/isJevAvailableInWorkspaceSelector';
import { useAiChatAssistantProfile } from '@/ai-chat/hooks/useAiChatAssistantProfile';
import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { isAiChatMentionOnlyRepliesCalloutDismissedState } from '@/ai-chat/states/isAiChatMentionOnlyRepliesCalloutDismissedState';
import { useAiChatThreadMembers } from '@/ai-chat/threads/hooks/useAiChatThreadMembers';
import { aiChatThreadRecordFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadRecordFamilySelector';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import {
  AiChatAssistantMode,
  FeatureFlagKey,
} from '~/generated-metadata/graphql';

export const AiChatMentionOnlyRepliesCallout = () => {
  const { t } = useLingui();
  const { threadId } = useAiChatInstanceOrThrow();
  const thread = useAtomFamilySelectorValue(
    aiChatThreadRecordFamilySelector,
    threadId,
  );
  const threadMembers = useAiChatThreadMembers(thread);
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const isJevAvailableInWorkspace = useAtomStateValue(
    isJevAvailableInWorkspaceSelector,
  );
  const isAiChatInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );
  const [
    isAiChatMentionOnlyRepliesCalloutDismissed,
    setIsAiChatMentionOnlyRepliesCalloutDismissed,
  ] = useAtomState(isAiChatMentionOnlyRepliesCalloutDismissedState);
  const { displayName: assistantName } = useAiChatAssistantProfile();

  if (
    isAiChatMentionOnlyRepliesCalloutDismissed ||
    isJevAvailableInWorkspace ||
    !isAiChatInboxEnabled ||
    threadMembers.length < 2 ||
    currentWorkspace?.aiChatInboxAssistantMode !== AiChatAssistantMode.AUTOMATIC
  ) {
    return null;
  }

  return (
    <Callout
      fullWidth
      status="info"
      title={t`Mention @${assistantName} to get a reply or update ${assistantName} participation behavior in settings`}
      closeLabel={t`Close`}
      onDismiss={() => setIsAiChatMentionOnlyRepliesCalloutDismissed(true)}
    />
  );
};
