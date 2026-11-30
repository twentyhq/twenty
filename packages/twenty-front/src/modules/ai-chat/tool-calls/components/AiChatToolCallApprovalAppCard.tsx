import { Suspense } from 'react';
import { type FrontComponentToolCallApprovalResponse } from 'twenty-sdk/front-component';
import { type ProposedToolCall } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { AiChatToolCallApprovalArgumentsCard } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalArgumentsCard';
import { useAnswerToolCallApproval } from '@/ai-chat/tool-calls/hooks/useAnswerToolCallApproval';
import { FrontComponentSkeletonLoader } from '@/front-components/components/FrontComponentSkeletonLoader';
import { LazyFrontComponentRenderer } from '@/front-components/components/LazyFrontComponentRenderer';

type AiChatToolCallApprovalAppCardProps = {
  toolCallId: string;
  proposal: ProposedToolCall;
  frontComponentId: string;
};

export const AiChatToolCallApprovalAppCard = ({
  toolCallId,
  proposal,
  frontComponentId,
}: AiChatToolCallApprovalAppCardProps) => {
  const { pendingResponse, answerToolCallApproval } = useAnswerToolCallApproval(
    { toolCallId, proposal },
  );

  const handleToolCallApprovalAnswer = (
    response: FrontComponentToolCallApprovalResponse,
  ) =>
    answerToolCallApproval(
      response.decision === 'approve'
        ? {
            decision: 'approve',
            arguments: response.arguments ?? proposal.arguments,
          }
        : { decision: 'reject' },
    );

  const standardCard = (
    <AiChatToolCallApprovalArgumentsCard
      toolCallId={toolCallId}
      proposal={proposal}
    />
  );

  return (
    <div data-blocking-tool-card>
      <Suspense fallback={<FrontComponentSkeletonLoader />}>
        <LazyFrontComponentRenderer
          hostInstanceId={`ai-chat-tool-call-${toolCallId}`}
          frontComponentId={frontComponentId}
          toolCall={{
            toolCallId,
            toolName: proposal.toolName,
            status: isDefined(pendingResponse)
              ? 'approval-responded'
              : 'approval-requested',
            input: proposal.arguments,
          }}
          onToolCallApprovalAnswer={handleToolCallApprovalAnswer}
          loadingFallback={<FrontComponentSkeletonLoader />}
          unavailableFallback={standardCard}
          errorFallback={standardCard}
        />
      </Suspense>
    </div>
  );
};
