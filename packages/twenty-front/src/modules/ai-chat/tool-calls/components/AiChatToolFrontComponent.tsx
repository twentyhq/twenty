import { LazyFrontComponentRenderer } from '@/front-components/components/LazyFrontComponentRenderer';
import { styled } from '@linaria/react';
import { type ReactNode, Suspense } from 'react';
import { type FrontComponentToolCall } from 'twenty-sdk/front-component';
import { type ToolCallApprovalResponse } from 'twenty-shared/ai';
import { type ApprovalCardPager } from 'twenty-ui/components/feedback';
import { themeCssVariables } from 'twenty-ui/theme';

import { FrontComponentSkeletonLoader } from '@/front-components/components/FrontComponentSkeletonLoader';

const StyledContainer = styled.div`
  background: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: ${themeCssVariables.border.radius.md};
  overflow: hidden;
`;

type AiChatToolFrontComponentProps = {
  frontComponentId: string;
  toolCall: FrontComponentToolCall;
  onToolCallApprovalAnswer?: (response: ToolCallApprovalResponse) => void;
  toolCallRequestPager?: ApprovalCardPager | null;
  unavailableFallback: ReactNode;
  errorFallback?: ReactNode;
  isBoxed?: boolean;
};

export const AiChatToolFrontComponent = ({
  frontComponentId,
  toolCall,
  onToolCallApprovalAnswer,
  toolCallRequestPager,
  unavailableFallback,
  errorFallback,
  isBoxed = true,
}: AiChatToolFrontComponentProps) => {
  const frontComponent = (
    <Suspense fallback={<FrontComponentSkeletonLoader />}>
      <LazyFrontComponentRenderer
        hostInstanceId={`ai-chat-tool-call-${toolCall.toolCallId}`}
        frontComponentId={frontComponentId}
        toolCallBinding={{
          toolCall,
          onApprovalAnswer: onToolCallApprovalAnswer,
          requestPager: toolCallRequestPager,
        }}
        loadingFallback={<FrontComponentSkeletonLoader />}
        unavailableFallback={unavailableFallback}
        errorFallback={errorFallback}
      />
    </Suspense>
  );

  return isBoxed ? (
    <StyledContainer>{frontComponent}</StyledContainer>
  ) : (
    frontComponent
  );
};
