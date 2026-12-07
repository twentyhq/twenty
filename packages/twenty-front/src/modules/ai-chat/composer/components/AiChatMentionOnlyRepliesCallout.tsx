import { useLingui } from '@lingui/react/macro';
import { Callout } from 'twenty-ui/components/feedback';

import { jevAvailabilitySelector } from '@/ai/states/selectors/jevAvailabilitySelector';
import { useAiChatDraftParticipants } from '@/ai-chat/composer/hooks/useAiChatDraftParticipants';
import { useAiChatAssistantProfile } from '@/ai-chat/hooks/useAiChatAssistantProfile';
import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { useIsOnNewAiChatSlot } from '@/ai-chat/hooks/useIsOnNewAiChatSlot';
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

export const AiChatMentionOnlyRepliesCallout = () => {
  const { t } = useLingui();
  const { threadId } = useAiChatInstanceOrThrow();
  const thread = useAtomFamilySelectorValue(
    aiChatThreadRecordFamilySelector,
    threadId,
  );
  const threadMembers = useAiChatThreadMembers(thread);
  const isOnNewAiChatSlot = useIsOnNewAiChatSlot();
  const { workspaceMembers: draftRecipients } = useAiChatDraftParticipants();
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const jevAvailability = useAtomStateValue(jevAvailabilitySelector);
  const isAiChatInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );
  const canEditAiSettings = useHasPermissionFlag(
    PermissionFlagType.AI_SETTINGS,
  );
  const [
    isAiChatMentionOnlyRepliesCalloutDismissed,
    setIsAiChatMentionOnlyRepliesCalloutDismissed,
  ] = useAtomState(isAiChatMentionOnlyRepliesCalloutDismissedState);
  const { displayName: assistantName } = useAiChatAssistantProfile();
  // saved members include the sender, the draft's recipients do not
  const hasOtherMembers = isOnNewAiChatSlot
    ? draftRecipients.length > 0
    : threadMembers.length > 1;

  if (
    isAiChatMentionOnlyRepliesCalloutDismissed ||
    jevAvailability === 'AVAILABLE' ||
    !isAiChatInboxEnabled ||
    !hasOtherMembers ||
    currentWorkspace?.aiChatInboxAssistantMode !== AiChatAssistantMode.AUTOMATIC
  ) {
    return null;
  }

  return (
    <Callout
      fullWidth
      status="info"
      title={
        canEditAiSettings
          ? t`Mention @${assistantName} to get a reply or update ${assistantName} participation behavior in settings`
          : t`Mention @${assistantName} to get a reply`
      }
      closeLabel={t`Close`}
      onDismiss={() => setIsAiChatMentionOnlyRepliesCalloutDismissed(true)}
    />
  );
};
