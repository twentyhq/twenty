import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { getWorkspaceMemberNameOrEmail } from 'twenty-shared/workspace';

import { AiChatDraftIntroAvatars } from '@/ai-chat/composer/components/AiChatDraftIntroAvatars';
import { AiChatDraftIntroChannelLine } from '@/ai-chat/composer/components/AiChatDraftIntroChannelLine';
import { AiChatDraftIntroLayout } from '@/ai-chat/composer/components/AiChatDraftIntroLayout';
import { useAiChatDraftParticipants } from '@/ai-chat/composer/hooks/useAiChatDraftParticipants';
import { formatAiChatParticipantNames } from '@/ai-chat/composer/utils/formatAiChatParticipantNames';
import { getAiChatDraftIntroStatus } from '@/ai-chat/composer/utils/getAiChatDraftIntroStatus';
import { getAiChatParticipantShortName } from '@/ai-chat/composer/utils/getAiChatParticipantShortName';
import { useAiChatAssistantProfile } from '@/ai-chat/hooks/useAiChatAssistantProfile';
import { onlineWorkspaceMemberIdsState } from '@/tab-presence/states/onlineWorkspaceMemberIdsState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const AiChatDraftIntro = () => {
  const { i18n } = useLingui();
  const { displayName: assistantDisplayName } = useAiChatAssistantProfile();
  const { channel, isAssistantParticipant, workspaceMembers } =
    useAiChatDraftParticipants();
  const onlineWorkspaceMemberIds = useAtomStateValue(
    onlineWorkspaceMemberIdsState,
  );

  const title = formatAiChatParticipantNames([
    ...(isAssistantParticipant ? [assistantDisplayName] : []),
    ...(workspaceMembers.length === 1
      ? workspaceMembers.map(getWorkspaceMemberNameOrEmail)
      : workspaceMembers.map(getAiChatParticipantShortName)),
  ]);

  const status = getAiChatDraftIntroStatus({
    workspaceMembers,
    onlineWorkspaceMemberIds,
    isAssistantParticipant,
    assistantDisplayName,
  })
    .map((statusPart) => i18n._(statusPart))
    .join(' · ');

  return (
    <AiChatDraftIntroLayout
      visual={<AiChatDraftIntroAvatars />}
      title={title}
      status={status}
    >
      {isDefined(channel) && <AiChatDraftIntroChannelLine channel={channel} />}
    </AiChatDraftIntroLayout>
  );
};
