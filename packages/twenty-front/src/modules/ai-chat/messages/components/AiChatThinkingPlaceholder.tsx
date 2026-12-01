import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { ThinkingOrbitLoaderIcon } from 'twenty-ui/icon';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { ShimmeringText } from '@/ai-chat/components/ShimmeringText';
import { AiChatMessageAuthorHeader } from '@/ai-chat/messages/components/AiChatMessageAuthorHeader';
import { AGENT_MESSAGE_ROLE } from '@/ai-chat/messages/constants/AgentMessageRole';
import { type RenderAiChatAuthorHeader } from '@/ai-chat/thinking-steps/types/RenderAiChatAuthorHeader';

const PENDING_ASSISTANT_MESSAGE_ID = 'pending-assistant-response';

const StyledPlaceholder = styled.div`
  @media (prefers-reduced-motion: no-preference) {
    animation: thinking-placeholder-fade-in
      calc(${themeCssVariables.animation.duration.normal} * 1s) ease-out both;
  }

  @keyframes thinking-placeholder-fade-in {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
`;

const StyledSeparator = styled.span`
  color: ${themeCssVariables.font.color.light};
`;

const StyledLabel = styled(ShimmeringText)`
  font-size: ${themeCssVariables.font.size.md};
  line-height: inherit;
  white-space: nowrap;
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
};

export const AiChatThinkingPlaceholder = ({
  renderAuthorHeader,
  hasPendingAuthorHeader = false,
}: AiChatThinkingPlaceholderProps) => {
  const { t } = useLingui();
  const theme = useTheme();

  const thinkingStatus = (
    <>
      <StyledSeparator>·</StyledSeparator>
      <StyledLabel>{t`Thinking`}</StyledLabel>
    </>
  );

  if (isDefined(renderAuthorHeader)) {
    return renderAuthorHeader({ isWorking: true, status: thinkingStatus });
  }

  return (
    <StyledPlaceholder>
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
          <StyledLabel>{t`Thinking`}</StyledLabel>
        </StyledLoaderRow>
      )}
    </StyledPlaceholder>
  );
};
