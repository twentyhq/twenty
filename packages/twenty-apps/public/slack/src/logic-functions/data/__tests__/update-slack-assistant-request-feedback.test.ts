import { beforeEach, describe, expect, it } from 'vitest';

import { updateSlackAssistantRequestFeedback } from 'src/logic-functions/data/update-slack-assistant-request-feedback';

type RequestRecord = {
  id: string;
  feedbackRating?: string;
  deletedAt?: string;
};

type FeedbackMutation = {
  updateSlackAssistantRequests: {
    __args: {
      data: { feedbackRating: string };
      filter: { id?: { eq: string }; deletedAt?: { is: 'NULL' } };
    };
  };
};

const createClientFake = (requests: RequestRecord[]) => ({
  mutation: async ({ updateSlackAssistantRequests }: FeedbackMutation) => {
    const { data, filter } = updateSlackAssistantRequests.__args;

    const matchingRequests = requests.filter(
      (request) =>
        (filter.id === undefined || request.id === filter.id.eq) &&
        (filter.deletedAt === undefined || request.deletedAt === undefined),
    );

    for (const request of matchingRequests) {
      request.feedbackRating = data.feedbackRating;
    }

    return {
      updateSlackAssistantRequests: matchingRequests.map(({ id }) => ({ id })),
    };
  },
});

describe('updateSlackAssistantRequestFeedback', () => {
  let requests: RequestRecord[];

  beforeEach(() => {
    requests = [{ id: 'request-1' }];
  });

  it('should store the rating on the request', async () => {
    const isFeedbackSaved = await updateSlackAssistantRequestFeedback(
      createClientFake(requests),
      { id: 'request-1', feedbackRating: 'POSITIVE' },
    );

    expect(isFeedbackSaved).toBe(true);
    expect(requests[0].feedbackRating).toBe('POSITIVE');
  });

  it('should not rate a request that was deleted', async () => {
    requests[0].deletedAt = '2026-11-26T10:05:00.000Z';

    const isFeedbackSaved = await updateSlackAssistantRequestFeedback(
      createClientFake(requests),
      { id: 'request-1', feedbackRating: 'POSITIVE' },
    );

    expect(isFeedbackSaved).toBe(false);
    expect(requests[0].feedbackRating).toBeUndefined();
  });
});
