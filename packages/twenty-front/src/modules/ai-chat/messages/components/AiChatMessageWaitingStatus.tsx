import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { Text } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

import { type AiChatPendingToolCall } from '@/ai-chat/tool-calls/types/AiChatPendingToolCall';

const StyledWaitingStatus = styled.span`
  align-items: center;
  display: inline-flex;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
`;

const StyledSeparator = styled.span`
  color: ${themeCssVariables.font.color.light};
`;

type AiChatMessageWaitingStatusProps = {
  pendingToolCallKind: AiChatPendingToolCall['kind'];
};

export const AiChatMessageWaitingStatus = ({
  pendingToolCallKind,
}: AiChatMessageWaitingStatusProps) => {
  const { t } = useLingui();
  const label =
    pendingToolCallKind === 'toolCallApproval'
      ? t`Waiting for your approval`
      : t`Waiting for your answer`;

  return (
    <StyledWaitingStatus>
      <StyledSeparator aria-hidden>·</StyledSeparator>
      <Text render={<span />} size="md" color="tertiary" truncate>
        {label}
      </Text>
    </StyledWaitingStatus>
  );
};
