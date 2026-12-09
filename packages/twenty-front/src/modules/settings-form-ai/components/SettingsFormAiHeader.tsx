import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { Text } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatAssistantAvatar } from '@/ai-chat/components/AiChatAssistantAvatar';
import { useAiChatAssistantProfile } from '@/ai-chat/hooks/useAiChatAssistantProfile';
import { ThinkingStepsStatus } from '@/ai-chat/thinking-steps/components/ThinkingStepsStatus';
import { THINKING_STEPS_THINKING_LABEL_KEY } from '@/ai-chat/thinking-steps/constants/ThinkingStepsThinkingLabelKey';

const StyledHeader = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  line-height: ${themeCssVariables.spacing[4]};
  padding: ${themeCssVariables.spacing[3]} ${themeCssVariables.spacing[3]}
    ${themeCssVariables.spacing[2]};
`;

const StyledIdentity = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
`;

const StyledSeparator = styled.span`
  color: ${themeCssVariables.font.color.light};
`;

type SettingsFormAiHeaderProps = {
  isRunning: boolean;
  hasReply: boolean;
};

export const SettingsFormAiHeader = ({
  isRunning,
  hasReply,
}: SettingsFormAiHeaderProps) => {
  const { t } = useLingui();
  const { displayName } = useAiChatAssistantProfile();

  const shouldShowInvitation = !isRunning && !hasReply;

  return (
    <StyledHeader>
      <AiChatAssistantAvatar
        size={16}
        activity={isRunning ? 'busy' : 'static'}
      />
      <StyledIdentity role="status">
        <Text
          render={<span />}
          size="md"
          color="primary"
          weight="semibold"
          truncate
        >
          {displayName}
        </Text>
        {isRunning && (
          <ThinkingStepsStatus
            labelKey={THINKING_STEPS_THINKING_LABEL_KEY}
            label={t`Thinking`}
          />
        )}
        {shouldShowInvitation && (
          <>
            <StyledSeparator aria-hidden>·</StyledSeparator>
            <Text render={<span />} size="md" color="tertiary" truncate>
              {t`I can help you fill in this form`}
            </Text>
          </>
        )}
      </StyledIdentity>
    </StyledHeader>
  );
};
