import { aiChatThreadToolCallRequestsFamilySelector } from '@/ai-chat/tool-calls/states/selectors/aiChatThreadToolCallRequestsFamilySelector';
import { isReviewingAiChatRecordApprovals } from '@/ai-chat/tool-calls/utils/isReviewingAiChatRecordApprovals';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const aiChatThreadRequestStackToolCallIdsFamilySelector =
  createAtomFamilySelector<string[], { threadId: string }>({
    key: 'aiChatThreadRequestStackToolCallIdsFamilySelector',
    get:
      ({ threadId }) =>
      ({ get }) => {
        const toolCallRequests = get(
          aiChatThreadToolCallRequestsFamilySelector,
          { threadId },
        );
        const isReviewingRecordApprovals =
          isReviewingAiChatRecordApprovals(toolCallRequests);

        return toolCallRequests
          .filter(
            ({ status }) => status === 'pending' || !isReviewingRecordApprovals,
          )
          .map(({ toolCallId }) => toolCallId);
      },
    areEqual: isDeeplyEqual,
  });
