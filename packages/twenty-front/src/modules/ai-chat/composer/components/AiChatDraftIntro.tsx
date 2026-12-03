import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { getWorkspaceMemberNameOrEmail } from 'twenty-shared/workspace';
import { AvatarGroup } from 'twenty-ui/components/data-display';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { Heading, Text } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatAssistantAvatar } from '@/ai-chat/components/AiChatAssistantAvatar';
import { AI_CHAT_DRAFT_INTRO_MAX_LISTED_PARTICIPANTS } from '@/ai-chat/composer/constants/AiChatDraftIntroMaxListedParticipants';
import { useAiChatDraftParticipants } from '@/ai-chat/composer/hooks/useAiChatDraftParticipants';
import { useFormatAiChatParticipantNames } from '@/ai-chat/composer/hooks/useFormatAiChatParticipantNames';
import { getAiChatParticipantFirstName } from '@/ai-chat/composer/utils/getAiChatParticipantFirstName';
import { useAiChatAssistantProfile } from '@/ai-chat/hooks/useAiChatAssistantProfile';
import { onlineWorkspaceMemberIdsState } from '@/tab-presence/states/onlineWorkspaceMemberIdsState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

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

const StyledParticipantAvatar = styled.span`
  border-radius: ${themeCssVariables.border.radius.rounded};
  box-shadow: 0 0 0 ${themeCssVariables.spacing['0.5']}
    ${themeCssVariables.background.primary};
  corner-shape: round;
  display: flex;
  position: relative;
`;

const StyledPresenceDot = styled.span<{ isOnline: boolean }>`
  background: ${({ isOnline }) =>
    isOnline
      ? themeCssVariables.color.green
      : themeCssVariables.grayScale.gray9};
  border-radius: ${themeCssVariables.border.radius.rounded};
  bottom: 0;
  box-shadow: 0 0 0 ${themeCssVariables.spacing['0.5']}
    ${themeCssVariables.background.primary};
  corner-shape: round;
  height: calc(${themeCssVariables.spacing[5]} / 2);
  position: absolute;
  right: 0;
  width: calc(${themeCssVariables.spacing[5]} / 2);
  z-index: 1;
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

export const AiChatDraftIntro = () => {
  const { t } = useLingui();
  const { displayName: assistantDisplayName } = useAiChatAssistantProfile();
  const { isAssistantParticipant, workspaceMembers } =
    useAiChatDraftParticipants();
  const onlineWorkspaceMemberIds = useAtomStateValue(
    onlineWorkspaceMemberIdsState,
  );
  const formatAiChatParticipantNames = useFormatAiChatParticipantNames();

  const isPresenceKnown = isDefined(onlineWorkspaceMemberIds);
  const isOnline = (workspaceMemberId: string) =>
    onlineWorkspaceMemberIds?.includes(workspaceMemberId) ?? false;
  const assistantNames = isAssistantParticipant ? [assistantDisplayName] : [];
  const [singleWorkspaceMember] = workspaceMembers;
  const hasSingleWorkspaceMember = workspaceMembers.length === 1;

  const title = formatAiChatParticipantNames([
    ...(hasSingleWorkspaceMember
      ? [getWorkspaceMemberNameOrEmail(singleWorkspaceMember)]
      : workspaceMembers.map(getAiChatParticipantFirstName)),
    ...assistantNames,
  ]);

  const getWorkspaceMembersStatus = () => {
    if (hasSingleWorkspaceMember) {
      if (!isPresenceKnown) {
        return [];
      }

      if (!isAssistantParticipant) {
        return [isOnline(singleWorkspaceMember.id) ? t`Online` : t`Offline`];
      }

      const firstName = getAiChatParticipantFirstName(singleWorkspaceMember);

      return [
        isOnline(singleWorkspaceMember.id)
          ? t`${firstName} is online`
          : t`${firstName} is offline`,
      ];
    }

    const peopleCount = workspaceMembers.length;
    const onlineCount = workspaceMembers.filter(({ id }) =>
      isOnline(id),
    ).length;

    return [
      t`${peopleCount} people`,
      ...(isPresenceKnown ? [t`${onlineCount} online`] : []),
    ];
  };

  const getAssistantStatus = () => {
    if (!isAssistantParticipant) {
      return [];
    }

    return workspaceMembers.length === 0
      ? [t`Your AI assistant`]
      : [t`${assistantDisplayName} can join in`];
  };

  const status = [
    ...(workspaceMembers.length > 0 ? getWorkspaceMembersStatus() : []),
    ...getAssistantStatus(),
  ].join(' · ');

  const workspaceMemberAvatars = workspaceMembers.map((workspaceMember) => {
    const name = getWorkspaceMemberNameOrEmail(workspaceMember);

    return (
      <StyledParticipantAvatar key={workspaceMember.id}>
        <Avatar
          name={name}
          imageProps={{ alt: name }}
          colorSeed={workspaceMember.id}
          src={getAbsoluteImageUrl(workspaceMember.avatarUrl)}
          size="xxl"
          shape="circle"
        />
        {isPresenceKnown && (
          <StyledPresenceDot
            role="img"
            aria-label={isOnline(workspaceMember.id) ? t`Online` : t`Offline`}
            isOnline={isOnline(workspaceMember.id)}
          />
        )}
      </StyledParticipantAvatar>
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
    <StyledIntro>
      <AvatarGroup
        avatars={[...workspaceMemberAvatars, ...assistantAvatars]}
        maxVisible={AI_CHAT_DRAFT_INTRO_MAX_LISTED_PARTICIPANTS}
        overlap="left"
        overlapOffset={themeCssVariables.spacing[3]}
        renderOverflow={(hiddenCount) => (
          <StyledOverflowCount>+{hiddenCount}</StyledOverflowCount>
        )}
      />
      <StyledNames>
        <Heading level={2} size="lg">
          {title}
        </Heading>
        {status.length > 0 && <Text color="tertiary">{status}</Text>}
      </StyledNames>
    </StyledIntro>
  );
};
