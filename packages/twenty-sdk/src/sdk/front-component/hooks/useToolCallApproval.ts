import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import {
  type AnswerToolCallApprovalFunction,
  frontComponentHostCommunicationApi,
} from '../globals/frontComponentHostCommunicationApi';
import { useToolCall } from './useToolCall';

export const useToolCallApproval = () => {
  const toolCall = useToolCall();
  const [clickedDecision, setClickedDecision] = useState<
    'approve' | 'reject' | null
  >(null);

  const answerToolCallApproval: AnswerToolCallApprovalFunction = (response) => {
    const answerToolCallApprovalFunction =
      frontComponentHostCommunicationApi.answerToolCallApproval;

    if (!isDefined(answerToolCallApprovalFunction)) {
      throw new Error('answerToolCallApprovalFunction is not set');
    }

    setClickedDecision(response.decision);

    return answerToolCallApprovalFunction(response);
  };

  return {
    canAnswer: toolCall?.status === 'approval-requested',
    pendingDecision:
      toolCall?.status === 'approval-responded' ? clickedDecision : null,
    approve: (toolArguments?: Record<string, unknown>) =>
      answerToolCallApproval({ decision: 'approve', arguments: toolArguments }),
    reject: () => answerToolCallApproval({ decision: 'reject' }),
  };
};
