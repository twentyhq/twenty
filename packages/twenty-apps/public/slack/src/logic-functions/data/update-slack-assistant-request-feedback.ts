import { isNonEmptyArray } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';

import { type SlackAssistantFeedbackRating } from 'src/logic-functions/types/slack-assistant-feedback-rating.type';

export const updateSlackAssistantRequestFeedback = async (
  client: Pick<CoreApiClient, 'mutation'>,
  {
    id,
    feedbackRating,
  }: {
    id: string;
    feedbackRating: SlackAssistantFeedbackRating;
  },
): Promise<boolean> => {
  const mutationResult = await client.mutation({
    updateSlackAssistantRequests: {
      __args: {
        data: { feedbackRating },
        filter: { id: { eq: id }, deletedAt: { is: 'NULL' } },
      },
      id: true,
    },
  });

  return isNonEmptyArray(mutationResult.updateSlackAssistantRequests);
};
