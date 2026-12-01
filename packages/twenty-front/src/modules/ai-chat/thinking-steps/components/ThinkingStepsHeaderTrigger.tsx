import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { Collapsible } from 'twenty-ui/primitives/layout';
import { themeCssVariables } from 'twenty-ui/theme';

import { type RenderAiChatAuthorHeader } from '@/ai-chat/thinking-steps/types/RenderAiChatAuthorHeader';

const StyledHeaderTrigger = styled.div`
  border-radius: ${themeCssVariables.border.radius.sm};
  cursor: pointer;
  width: fit-content;

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.color.blue};
    outline-offset: 2px;
  }
`;

const StyledStatusSeparator = styled.span`
  color: ${themeCssVariables.font.color.light};
`;

type ThinkingStepsHeaderTriggerProps = {
  renderAuthorHeader: RenderAiChatAuthorHeader;
  isWorking: boolean;
  workingIndicator: ReactNode;
};

export const ThinkingStepsHeaderTrigger = ({
  renderAuthorHeader,
  isWorking,
  workingIndicator,
}: ThinkingStepsHeaderTriggerProps) => (
  <Collapsible.Trigger nativeButton={false} render={<StyledHeaderTrigger />}>
    {renderAuthorHeader({
      isWorking,
      status: isWorking ? (
        <>
          <StyledStatusSeparator>·</StyledStatusSeparator>
          {workingIndicator}
        </>
      ) : undefined,
    })}
  </Collapsible.Trigger>
);
