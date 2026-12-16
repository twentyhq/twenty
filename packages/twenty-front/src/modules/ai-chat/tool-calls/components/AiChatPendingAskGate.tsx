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
    --dock-bottom-border-width: 0;
    --dock-bottom-radius: 0;
    padding: 0 ${themeCssVariables.spacing[2]};
  }
`;

const StyledBlockingToolScroller = styled.div`
  --shadow-room: ${themeCssVariables.spacing[6]};
  margin: calc(-1 * var(--shadow-room)) calc(-1 * var(--shadow-room)) 0;
  max-height: calc(50dvh / var(--t-zoom, 1));
  overflow-y: auto;
  padding: var(--shadow-room) var(--shadow-room) 0;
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
          <StyledBlockingToolScroller>
            <AiChatPendingToolCallRequests />
          </StyledBlockingToolScroller>
        </StyledBlockingToolInset>
      )}
      {isComposerShown && children}
    </StyledInputStack>
  );
};
