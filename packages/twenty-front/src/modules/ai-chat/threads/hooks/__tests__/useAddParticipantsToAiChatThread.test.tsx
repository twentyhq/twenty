import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { act, renderHook } from '@testing-library/react';
import { INBOX_THREAD_PARTICIPANTS_ADD_MAX_COUNT } from 'twenty-shared/ai';

import { useAddParticipantsToAiChatThread } from '@/ai-chat/threads/hooks/useAddParticipantsToAiChatThread';

const mockMutate = jest.fn();
const mockCaptureException = jest.fn();
const mockEnqueueToast = jest.fn();

jest.mock('@apollo/client/react', () => ({
  useApolloClient: () => ({ mutate: mockMutate }),
}));

jest.mock('@lingui/react/macro', () => ({
  useLingui: () => ({ t: (strings: TemplateStringsArray) => strings.join('') }),
}));

jest.mock('twenty-ui/components/feedback', () => ({
  useToast: () => ({ enqueueToast: mockEnqueueToast }),
}));

jest.mock('@/error-handler/utils/sentryReporter', () => ({
  captureException: (error: Error) => mockCaptureException(error),
}));

jest.mock(
  '@/ai-chat/threads/hooks/useApplyOptimisticAiChatThreadUpdate',
  () => ({
    useApplyOptimisticAiChatThreadUpdate: () => ({
      applyOptimisticAiChatThreadUpdate: () => ({ rollback: jest.fn() }),
    }),
  }),
);

const WORKSPACE_MEMBER_IDS = Array.from(
  { length: INBOX_THREAD_PARTICIPANTS_ADD_MAX_COUNT + 1 },
  (_, index) => `member-${index}`,
);

describe('useAddParticipantsToAiChatThread', () => {
  beforeEach(() => jest.clearAllMocks());

  it.each([
    {
      description: 'report',
      error: new TypeError('Failed to fetch'),
      expectedCaptureCount: 1,
    },
    {
      description: 'leave to the Apollo error link',
      error: new CombinedGraphQLErrors({
        data: null,
        errors: [{ message: 'Not found' }],
      }),
      expectedCaptureCount: 0,
    },
  ])(
    'should $description a $error.name when only some members were added',
    async ({ error, expectedCaptureCount }) => {
      mockMutate
        .mockResolvedValueOnce({
          data: {
            addAgentChatThreadParticipants: WORKSPACE_MEMBER_IDS.slice(0, -1),
          },
        })
        .mockRejectedValueOnce(error);

      const { result } = renderHook(() => useAddParticipantsToAiChatThread());

      await act(async () => {
        await result.current.addParticipantsToAiChatThread({
          threadId: 'thread',
          workspaceMemberIds: WORKSPACE_MEMBER_IDS,
        });
      });

      expect(mockCaptureException).toHaveBeenCalledTimes(expectedCaptureCount);
      expect(mockEnqueueToast).toHaveBeenCalledTimes(1);
    },
  );
});
