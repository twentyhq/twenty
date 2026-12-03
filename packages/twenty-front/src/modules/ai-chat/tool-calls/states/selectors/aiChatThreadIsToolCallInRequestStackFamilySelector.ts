import { aiChatRecordApprovalAnsweringToolCallIdsFamilyState } from '@/ai-chat/tool-calls/states/aiChatRecordApprovalAnsweringToolCallIdsFamilyState';
import { aiChatThreadToolCallRequestsFamilySelector } from '@/ai-chat/tool-calls/states/selectors/aiChatThreadToolCallRequestsFamilySelector';
import { isReviewingAiChatRecordApprovals } from '@/ai-chat/tool-calls/utils/isReviewingAiChatRecordApprovals';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';

export const aiChatThreadIsToolCallInRequestStackFamilySelector =
  createAtomFamilySelector<boolean, { threadId: string; toolCallId: string }>({
    key: 'aiChatThreadIsToolCallInRequestStackFamilySelector',
    get:
      ({ threadId, toolCallId }) =>
      ({ get }) => {
        const toolCallRequests = get(
          aiChatThreadToolCallRequestsFamilySelector,
          { threadId },
        );
        const isReviewingRecordApprovals = isReviewingAiChatRecordApprovals({
          toolCallRequests,
          recordApprovalAnsweringToolCallIds: get(
            aiChatRecordApprovalAnsweringToolCallIdsFamilyState,
            { threadId },
          ),
        });

        return toolCallRequests.some(
          (toolCallRequest) =>
            toolCallRequest.toolCallId === toolCallId &&
            (toolCallRequest.status === 'pending' ||
              !isReviewingRecordApprovals),
        );
      },
  });
