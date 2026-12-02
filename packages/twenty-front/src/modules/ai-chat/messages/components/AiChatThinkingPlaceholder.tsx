import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { ThinkingOrbitLoaderIcon } from 'twenty-ui/icon';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { AiChatFadeIn } from '@/ai-chat/components/AiChatFadeIn';
import { AiChatMessageAuthorHeader } from '@/ai-chat/messages/components/AiChatMessageAuthorHeader';
import { AGENT_MESSAGE_ROLE } from '@/ai-chat/messages/constants/AgentMessageRole';
import { ThinkingStepsStatus } from '@/ai-chat/thinking-steps/components/ThinkingStepsStatus';
import { ThinkingStepsSummaryIndicator } from '@/ai-chat/thinking-steps/components/ThinkingStepsSummaryIndicator';
import { type RenderAiChatAuthorHeader } from '@/ai-chat/thinking-steps/types/RenderAiChatAuthorHeader';

const PENDING_ASSISTANT_MESSAGE_ID = 'pending-assistant-response';
const THINKING_LABEL_KEY = 'thinking';

const StyledPlainRow = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  min-height: 24px;
`;

const StyledLoaderRow = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  min-height: 24px;
`;

type AiChatThinkingPlaceholderProps = {
  renderAuthorHeader?: RenderAiChatAuthorHeader;
  hasPendingAuthorHeader?: boolean;
  isPlain?: boolean;
};

export const AiChatThinkingPlaceholder = ({
  renderAuthorHeader,
  hasPendingAuthorHeader = false,
  isPlain = false,
}: AiChatThinkingPlaceholderProps) => {
  const { t } = useLingui();
  const theme = useTheme();

  const thinkingStatus = (
    <ThinkingStepsStatus labelKey={THINKING_LABEL_KEY} label={t`Thinking`} />
  );

  if (isDefined(renderAuthorHeader)) {
    return renderAuthorHeader({ isWorking: true, status: thinkingStatus });
  }

  if (isPlain) {
    return (
      <AiChatFadeIn>
        <StyledPlainRow>
          <ThinkingStepsSummaryIndicator
            labelKey={THINKING_LABEL_KEY}
            label={t`Thinking`}
          />
        </StyledPlainRow>
      </AiChatFadeIn>
    );
  }

  return (
    <AiChatFadeIn>
      {hasPendingAuthorHeader ? (
        <AiChatMessageAuthorHeader
          messageId={PENDING_ASSISTANT_MESSAGE_ID}
          role={AGENT_MESSAGE_ROLE.ASSISTANT}
          metadata={{
            createdAt: new Date().toISOString(),
            isBuiltInAssistant: true,
          }}
          isAvatarAnimated
          status={thinkingStatus}
        />
      ) : (
        <StyledLoaderRow>
          <ThinkingOrbitLoaderIcon size={theme.icon.size.md} />
          <ThinkingStepsSummaryIndicator
            labelKey={THINKING_LABEL_KEY}
            label={t`Thinking`}
          />
        </StyledLoaderRow>
      )}
    </AiChatFadeIn>
  );
};
