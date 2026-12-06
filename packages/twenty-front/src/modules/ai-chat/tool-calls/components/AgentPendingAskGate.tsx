import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

import { AgentPendingToolCallRequests } from '@/ai-chat/tool-calls/components/AgentPendingToolCallRequests';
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
    --dock-bottom-border-width: 0;
    --dock-bottom-radius: 0;
    padding: 0 ${themeCssVariables.spacing[2]};
  }
`;

type AgentPendingAskGateProps = {
  children: ReactNode;
};

export const AgentPendingAskGate = ({ children }: AgentPendingAskGateProps) => {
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
          <AgentPendingToolCallRequests />
        </StyledBlockingToolInset>
      )}
      {isComposerShown && children}
    </StyledInputStack>
  );
};
