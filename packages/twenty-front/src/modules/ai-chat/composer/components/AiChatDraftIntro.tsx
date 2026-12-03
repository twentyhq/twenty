import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { getWorkspaceMemberNameOrEmail } from 'twenty-shared/workspace';
import { Heading, Text } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatDraftIntroAvatars } from '@/ai-chat/composer/components/AiChatDraftIntroAvatars';
import { useAiChatDraftParticipants } from '@/ai-chat/composer/hooks/useAiChatDraftParticipants';
import { formatAiChatParticipantNames } from '@/ai-chat/composer/utils/formatAiChatParticipantNames';
import { getAiChatDraftIntroStatus } from '@/ai-chat/composer/utils/getAiChatDraftIntroStatus';
import { getAiChatParticipantShortName } from '@/ai-chat/composer/utils/getAiChatParticipantShortName';
import { useAiChatAssistantProfile } from '@/ai-chat/hooks/useAiChatAssistantProfile';
import { onlineWorkspaceMemberIdsState } from '@/tab-presence/states/onlineWorkspaceMemberIdsState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const StyledIntro = styled.div`
  align-items: center;
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
  text-align: center;
`;

const StyledNames = styled.div`
  align-items: center;
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
`;

export const AiChatDraftIntro = () => {
  const { i18n } = useLingui();
  const { displayName: assistantDisplayName } = useAiChatAssistantProfile();
  const { isAssistantParticipant, workspaceMembers } =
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
    <StyledIntro>
      <AiChatDraftIntroAvatars />
      <StyledNames>
        <Heading level={2} size="lg">
          {title}
        </Heading>
        {isNonEmptyString(status) && <Text color="tertiary">{status}</Text>}
      </StyledNames>
    </StyledIntro>
  );
};
