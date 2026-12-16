import { useStore } from 'jotai';
import {
  PUBLISH_FRONT_COMPONENT_TOOL_NAME,
  type ProposedToolCall,
  type ToolCallApprovalResponse,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { useRefreshFrontComponents } from '@/ai-chat/tool-calls/hooks/useRefreshFrontComponents';
import { aiChatToolCallApprovalPendingResponseFamilyState } from '@/ai-chat/tool-calls/states/aiChatToolCallApprovalPendingResponseFamilyState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useAnswerAiChatToolCall } from '@/ai-chat/tool-calls/hooks/useAnswerAiChatToolCall';
import { buildRejectedToolCallOutput } from '@/ai-chat/tool-calls/utils/buildRejectedToolCallOutput';

export const useAnswerToolCallApproval = ({
  toolCallId,
  proposal,
}: {
  toolCallId: string;
  proposal: ProposedToolCall;
}) => {
  const { refreshFrontComponents } = useRefreshFrontComponents();
  const { answerAiChatToolCall } = useAnswerAiChatToolCall();
  const store = useStore();
  const aiChatToolCallApprovalPendingResponse = useAtomFamilyStateValue(
    aiChatToolCallApprovalPendingResponseFamilyState,
    { toolCallId },
  );

  const answerToolCallApproval = async (response: ToolCallApprovalResponse) => {
    const pendingResponseAtom =
      aiChatToolCallApprovalPendingResponseFamilyState.atomFamily({
        toolCallId,
      });

    if (isDefined(store.get(pendingResponseAtom))) {
      return;
    }

    store.set(pendingResponseAtom, response);

    const isAnswered = await answerAiChatToolCall({
      toolCallId,
      response,
      optimisticToolOutput:
        response.decision === 'reject'
          ? buildRejectedToolCallOutput({ proposal })
          : undefined,
    });

    if (
      isAnswered &&
      response.decision === 'approve' &&
      proposal.toolName === PUBLISH_FRONT_COMPONENT_TOOL_NAME
    ) {
      await refreshFrontComponents();
    }

    if (!isAnswered) {
      store.set(pendingResponseAtom, null);
    }
  };

  const approve = (
    approval: Omit<
      Extract<ToolCallApprovalResponse, { decision: 'approve' }>,
      'decision' | 'feedback'
    >,
  ) => {
    void answerToolCallApproval({ decision: 'approve', ...approval });
  };

  const reject = () => {
    void answerToolCallApproval({ decision: 'reject' });
  };

  return {
    pendingResponse: aiChatToolCallApprovalPendingResponse,
    isAnswering: isDefined(aiChatToolCallApprovalPendingResponse),
    approve,
    reject,
  };
};
