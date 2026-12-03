import { styled } from '@linaria/react';
import { getWorkspaceMemberNameOrEmail } from 'twenty-shared/workspace';
import { AvatarGroup } from 'twenty-ui/components/data-display';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatAssistantAvatar } from '@/ai-chat/components/AiChatAssistantAvatar';
import { AI_CHAT_DRAFT_INTRO_MAX_LISTED_PARTICIPANTS } from '@/ai-chat/composer/constants/AiChatDraftIntroMaxListedParticipants';
import { useAiChatDraftParticipants } from '@/ai-chat/composer/hooks/useAiChatDraftParticipants';
import { AiChatMemberPresence } from '@/ai-chat/threads/components/AiChatMemberPresence';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

const StyledParticipantAvatar = styled.span`
  border-radius: ${themeCssVariables.border.radius.rounded};
  box-shadow: 0 0 0 ${themeCssVariables.spacing['0.5']}
    ${themeCssVariables.background.primary};
  corner-shape: round;
  display: flex;
`;

const StyledOverflowCount = styled.span`
  align-items: center;
  background: ${themeCssVariables.background.tertiary};
  border-radius: ${themeCssVariables.border.radius.rounded};
  box-shadow: 0 0 0 ${themeCssVariables.spacing['0.5']}
    ${themeCssVariables.background.primary};
  color: ${themeCssVariables.font.color.secondary};
  corner-shape: round;
  display: flex;
  font-weight: ${themeCssVariables.font.weight.medium};
  height: ${themeCssVariables.spacing[10]};
  justify-content: center;
  width: ${themeCssVariables.spacing[10]};
`;

export const AiChatDraftIntroAvatars = () => {
  const { isAssistantParticipant, workspaceMembers } =
    useAiChatDraftParticipants();

  const workspaceMemberAvatars = workspaceMembers.map((workspaceMember) => {
    const name = getWorkspaceMemberNameOrEmail(workspaceMember);

    return (
      <AiChatMemberPresence
        key={workspaceMember.id}
        workspaceMemberId={workspaceMember.id}
        size="lg"
      >
        <StyledParticipantAvatar>
          <Avatar
            name={name}
            imageProps={{ alt: name }}
            colorSeed={workspaceMember.id}
            src={getAbsoluteImageUrl(workspaceMember.avatarUrl)}
            size="xxl"
            shape="circle"
          />
        </StyledParticipantAvatar>
      </AiChatMemberPresence>
    );
  });

  const assistantAvatars = isAssistantParticipant
    ? [
        <StyledParticipantAvatar key="assistant">
          <AiChatAssistantAvatar size={40} />
        </StyledParticipantAvatar>,
      ]
    : [];

  return (
    <AvatarGroup
      avatars={[...workspaceMemberAvatars, ...assistantAvatars]}
      maxVisible={AI_CHAT_DRAFT_INTRO_MAX_LISTED_PARTICIPANTS}
      overlap="left"
      overlapOffset={themeCssVariables.spacing[3]}
      renderOverflow={(hiddenCount) => (
        <StyledOverflowCount>+{hiddenCount}</StyledOverflowCount>
      )}
    />
  );
};
