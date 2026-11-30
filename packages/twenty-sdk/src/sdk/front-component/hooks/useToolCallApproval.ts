import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { frontComponentHostCommunicationApi } from '../globals/frontComponentHostCommunicationApi';
import { type FrontComponentToolCallApprovalDecision } from '../types/FrontComponentToolCallApprovalDecision';
import { type FrontComponentToolCallApprovalResponse } from '../types/FrontComponentToolCallApprovalResponse';
import { useToolCall } from './useToolCall';

export const useToolCallApproval = () => {
  const toolCall = useToolCall();
  const [pendingDecision, setPendingDecision] =
    useState<FrontComponentToolCallApprovalDecision | null>(null);

  const answerToolCallApproval = async (
    response: FrontComponentToolCallApprovalResponse,
  ) => {
    const answerToolCallApprovalFunction =
      frontComponentHostCommunicationApi.answerToolCallApproval;

    if (!isDefined(answerToolCallApprovalFunction)) {
      throw new Error('answerToolCallApprovalFunction is not set');
    }

    setPendingDecision(response.decision);

    let isAnswered = false;

    try {
      isAnswered = await answerToolCallApprovalFunction(response);
    } finally {
      if (!isAnswered) {
        setPendingDecision(null);
      }
    }
  };

  const approve = (toolArguments?: Record<string, unknown>) =>
    answerToolCallApproval({ decision: 'approve', arguments: toolArguments });

  const reject = () => answerToolCallApproval({ decision: 'reject' });

  return {
    canAnswer:
      toolCall?.status === 'approval-requested' && !isDefined(pendingDecision),
    pendingDecision,
    approve,
    reject,
  };
};
