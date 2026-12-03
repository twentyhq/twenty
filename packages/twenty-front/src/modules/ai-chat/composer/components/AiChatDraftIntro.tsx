import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { getWorkspaceMemberNameOrEmail } from 'twenty-shared/workspace';
import { Heading, Text } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatDraftIntroAvatars } from '@/ai-chat/composer/components/AiChatDraftIntroAvatars';
import { useAiChatDraftIntroStatus } from '@/ai-chat/composer/hooks/useAiChatDraftIntroStatus';
import { useAiChatDraftParticipants } from '@/ai-chat/composer/hooks/useAiChatDraftParticipants';
import { formatAiChatParticipantNames } from '@/ai-chat/composer/utils/formatAiChatParticipantNames';
import { getAiChatParticipantFirstName } from '@/ai-chat/composer/utils/getAiChatParticipantFirstName';
import { useAiChatAssistantProfile } from '@/ai-chat/hooks/useAiChatAssistantProfile';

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
  const { displayName: assistantDisplayName } = useAiChatAssistantProfile();
  const { isAssistantParticipant, workspaceMembers } =
    useAiChatDraftParticipants();
  const status = useAiChatDraftIntroStatus();

  const title = formatAiChatParticipantNames([
    ...(workspaceMembers.length === 1
      ? workspaceMembers.map(getWorkspaceMemberNameOrEmail)
      : workspaceMembers.map(getAiChatParticipantFirstName)),
    ...(isAssistantParticipant ? [assistantDisplayName] : []),
  ]);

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
