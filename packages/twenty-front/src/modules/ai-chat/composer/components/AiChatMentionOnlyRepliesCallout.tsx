import { useLingui } from '@lingui/react/macro';
import { SettingsPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { Callout } from 'twenty-ui/components/feedback';

import { isJevAvailableInWorkspaceSelector } from '@/ai/states/selectors/isJevAvailableInWorkspaceSelector';
import { useAiChatAssistantProfile } from '@/ai-chat/hooks/useAiChatAssistantProfile';
import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { isAiChatMentionOnlyRepliesCalloutDismissedState } from '@/ai-chat/states/isAiChatMentionOnlyRepliesCalloutDismissedState';
import { useAiChatThreadMembers } from '@/ai-chat/threads/hooks/useAiChatThreadMembers';
import { aiChatThreadRecordFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadRecordFamilySelector';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import {
  AiChatAssistantMode,
  FeatureFlagKey,
  PermissionFlagType,
} from '~/generated-metadata/graphql';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';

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
  const canEditAiSettings = useHasPermissionFlag(
    PermissionFlagType.AI_SETTINGS,
  );
  const navigateSettings = useNavigateSettings();
  const { displayName: assistantName } = useAiChatAssistantProfile();

  // a chat with one person and no channel always gets a reply, whatever the mode
  const isSharedChat = isDefined(thread?.channelId) || threadMembers.length > 1;

  if (
    isAiChatMentionOnlyRepliesCalloutDismissed ||
    isJevAvailableInWorkspace ||
    !isAiChatInboxEnabled ||
    !isSharedChat ||
    currentWorkspace?.aiChatInboxAssistantMode !== AiChatAssistantMode.AUTOMATIC
  ) {
    return null;
  }

  return (
    <Callout
      fullWidth
      status="info"
      title={t`Mention @${assistantName} to get a reply`}
      action={
        canEditAiSettings && (
          <Callout.Action
            type="button"
            onClick={() => navigateSettings(SettingsPath.AI)}
          >{t`AI settings`}</Callout.Action>
        )
      }
      closeLabel={t`Close`}
      onDismiss={() => setIsAiChatMentionOnlyRepliesCalloutDismissed(true)}
    />
  );
};
