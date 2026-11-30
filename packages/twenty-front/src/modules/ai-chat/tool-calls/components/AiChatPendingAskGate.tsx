import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatPendingToolCallRequests } from '@/ai-chat/tool-calls/components/AiChatPendingToolCallRequests';
import { useAiChatPendingToolCalls } from '@/ai-chat/tool-calls/hooks/useAiChatPendingToolCalls';

const StyledInputStack = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
`;

const StyledBlockingToolInset = styled.div`
  box-sizing: border-box;
  width: 100%;

  &[data-docked] {
    --approval-card-bottom-border-width: 0;
    --approval-card-bottom-radius: 0;
    padding: 0 ${themeCssVariables.spacing[2]};
  }

  &[data-docked] [data-blocking-tool-card] {
    border-bottom: 0;
    border-bottom-left-radius: 0;
    border-bottom-right-radius: 0;
  }
`;

type AiChatPendingAskGateProps = {
  children: ReactNode;
};

export const AiChatPendingAskGate = ({
  children,
}: AiChatPendingAskGateProps) => {
  const pendingToolCalls = useAiChatPendingToolCalls();
  const hasPendingToolCalls = pendingToolCalls.length > 0;
  const isComposerShown = pendingToolCalls.every(
    (pendingToolCall) =>
      pendingToolCall.kind === 'toolCallApproval' &&
      !pendingToolCall.isPostedByWorkflow,
  );

  return (
    <StyledInputStack>
      {hasPendingToolCalls && (
        <StyledBlockingToolInset data-docked={isComposerShown || undefined}>
          <AiChatPendingToolCallRequests pendingToolCalls={pendingToolCalls} />
        </StyledBlockingToolInset>
      )}
      {isComposerShown && children}
    </StyledInputStack>
  );
};
