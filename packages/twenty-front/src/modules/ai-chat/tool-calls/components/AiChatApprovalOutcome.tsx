import { styled } from '@linaria/react';
import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { Tag } from 'twenty-ui/primitives/data-display';
import { themeCssVariables } from 'twenty-ui/theme';

import { type AiChatApprovalReviewStatus } from '@/ai-chat/tool-calls/types/AiChatApprovalReviewStatus';

const STATUS_LABELS = {
  pending: msg`Pending`,
  running: msg`Running`,
};

const STATUS_COLORS = {
  pending: 'gray',
  running: 'blue',
} as const;

const StyledOutcome = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
  min-width: 0;
`;

const StyledDescription = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  font-size: ${themeCssVariables.font.size.sm};
  gap: ${themeCssVariables.spacing[2]};
  overflow-wrap: anywhere;
`;

type AiChatApprovalOutcomeProps = {
  status: AiChatApprovalReviewStatus;
};

export const AiChatApprovalOutcome = ({
  status,
}: AiChatApprovalOutcomeProps) => {
  const { t } = useLingui();

  return (
    <StyledOutcome>
      <StyledDescription>
        <Tag color={STATUS_COLORS[status]} variant="soft">
          {t(STATUS_LABELS[status])}
        </Tag>
      </StyledDescription>
    </StyledOutcome>
  );
};
