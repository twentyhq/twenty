import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { ThinkingOrbitLoaderIcon } from 'twenty-ui/icon';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { AiChatFadeIn } from '@/ai-chat/components/AiChatFadeIn';
import { AiChatMessageAuthorHeader } from '@/ai-chat/messages/components/AiChatMessageAuthorHeader';
import { AGENT_MESSAGE_ROLE } from '@/ai-chat/messages/constants/AgentMessageRole';
import { ThinkingStepsStatus } from '@/ai-chat/thinking-steps/components/ThinkingStepsStatus';
import { ThinkingStepsSummaryIndicator } from '@/ai-chat/thinking-steps/components/ThinkingStepsSummaryIndicator';
import { THINKING_STEPS_THINKING_LABEL_KEY } from '@/ai-chat/thinking-steps/constants/ThinkingStepsThinkingLabelKey';

const PENDING_ASSISTANT_MESSAGE_ID = 'pending-assistant-response';

const StyledRow = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  min-height: ${themeCssVariables.spacing[6]};
`;

type AiChatThinkingPlaceholderVariant = 'loader' | 'plain' | 'authorHeader';

type AiChatThinkingPlaceholderProps = {
  variant?: AiChatThinkingPlaceholderVariant;
};

export const AiChatThinkingPlaceholder = ({
  variant = 'loader',
}: AiChatThinkingPlaceholderProps) => {
  const { t } = useLingui();
  const theme = useTheme();

  const thinkingIndicator = (
    <ThinkingStepsSummaryIndicator
      labelKey={THINKING_STEPS_THINKING_LABEL_KEY}
      label={t`Thinking`}
    />
  );

  if (variant === 'plain') {
    return (
      <AiChatFadeIn>
        <StyledRow>{thinkingIndicator}</StyledRow>
      </AiChatFadeIn>
    );
  }

  if (variant === 'authorHeader') {
    return (
      <AiChatFadeIn>
        <AiChatMessageAuthorHeader
          messageId={PENDING_ASSISTANT_MESSAGE_ID}
          role={AGENT_MESSAGE_ROLE.ASSISTANT}
          metadata={{
            createdAt: new Date().toISOString(),
            isBuiltInAssistant: true,
          }}
          avatarActivity="busy"
          status={
            <ThinkingStepsStatus
              labelKey={THINKING_STEPS_THINKING_LABEL_KEY}
              label={t`Thinking`}
            />
          }
        />
      </AiChatFadeIn>
    );
  }

  return (
    <AiChatFadeIn>
      <StyledRow>
        <ThinkingOrbitLoaderIcon size={theme.icon.size.md} />
        {thinkingIndicator}
      </StyledRow>
    </AiChatFadeIn>
  );
};
