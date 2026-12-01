import { styled } from '@linaria/react';
import { Collapsible } from 'twenty-ui/primitives/layout';
import { themeCssVariables } from 'twenty-ui/theme';

import { ThinkingStepsStatus } from '@/ai-chat/thinking-steps/components/ThinkingStepsStatus';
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

type ThinkingStepsHeaderTriggerProps = {
  renderAuthorHeader: RenderAiChatAuthorHeader;
  isWorking: boolean;
  workingLabelKey: string;
  workingLabel: string;
};

export const ThinkingStepsHeaderTrigger = ({
  renderAuthorHeader,
  isWorking,
  workingLabelKey,
  workingLabel,
}: ThinkingStepsHeaderTriggerProps) => (
  <Collapsible.Trigger nativeButton={false} render={<StyledHeaderTrigger />}>
    {renderAuthorHeader({
      isWorking,
      status: isWorking ? (
        <ThinkingStepsStatus labelKey={workingLabelKey} label={workingLabel} />
      ) : undefined,
    })}
  </Collapsible.Trigger>
);
