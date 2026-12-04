import { useLingui } from '@lingui/react/macro';
import { SettingsPath } from 'twenty-shared/types';
import { Callout } from 'twenty-ui/components/feedback';
import { IconSettings } from 'twenty-ui/icon';

import { workspaceJevAvailabilitySelector } from '@/ai/states/selectors/workspaceJevAvailabilitySelector';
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
  const workspaceJevAvailability = useAtomStateValue(
    workspaceJevAvailabilitySelector,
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

  const isAutomaticModeLimitedToMentions =
    isAiChatInboxEnabled &&
    currentWorkspace?.aiChatInboxAssistantMode ===
      AiChatAssistantMode.AUTOMATIC &&
    workspaceJevAvailability !== 'available';

  if (
    isAiChatMentionOnlyRepliesCalloutDismissed ||
    !isAutomaticModeLimitedToMentions ||
    threadMembers.length < 2
  ) {
    return null;
  }

  return (
    <Callout
      fullWidth
      status="info"
      title={t`Mention @${assistantName} to get a reply`}
      description={t`In chats with other people, ${assistantName} only replies when mentioned.`}
      action={
        canEditAiSettings ? (
          <Callout.Action
            type="button"
            startIcon={<IconSettings />}
            onClick={() => navigateSettings(SettingsPath.AI)}
          >{t`AI settings`}</Callout.Action>
        ) : undefined
      }
      closeLabel={t`Close`}
      onDismiss={() => setIsAiChatMentionOnlyRepliesCalloutDismissed(true)}
    />
  );
};
