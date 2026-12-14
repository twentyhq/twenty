import { AiChatTestInstance } from '@/ai-chat/testing/AiChatTestInstance';
import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { act, renderHook } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { isToolUIPart } from 'ai';

import { refetchAiChatThreadMessages } from '@/ai-chat/utils/refetchAiChatThreadMessages';
import { useAnswerAiChatToolCall } from '@/ai-chat/tool-calls/hooks/useAnswerAiChatToolCall';
import { aiChatThreadReplyErrorFamilyState } from '@/ai-chat/states/reply/aiChatThreadReplyErrorFamilyState';
import { aiChatThreadReplyStatusFamilyState } from '@/ai-chat/states/reply/aiChatThreadReplyStatusFamilyState';
import { aiChatThreadDisplayedMessagesFamilyState } from '@/ai-chat/states/display/aiChatThreadDisplayedMessagesFamilyState';
import { AiChatErrorCode } from '@/ai-chat/utils/aiChatErrorCode';
import { createAiChatCodedError } from '@/ai-chat/utils/createAiChatCodedError';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { hasReachedCurrentBillingPeriodCapSelector } from '@/workspace/states/hasReachedCurrentBillingPeriodCapSelector';
import { markWorkspaceCreditsExhausted } from '@/workspace/utils/updateWorkspaceResourceCreditCap';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';

jest.mock('@/ai-chat/utils/refetchAiChatThreadMessages', () => ({
  refetchAiChatThreadMessages: jest.fn(),
}));

const mutate = jest.fn();
jest.mock('@/object-metadata/hooks/useApolloCoreClient', () => ({
  useApolloCoreClient: () => ({ mutate }),
}));
const enqueueToast = jest.fn();
jest.mock('twenty-ui/components/feedback', () => ({
  useToast: () => ({ enqueueToast }),
}));
const loadFrontComponentApplicationTokenPair = jest.fn(async () => ({
  applicationAccessToken: { token: 'application-access-token' },
}));
jest.mock(
  '@/front-components/hooks/useFrontComponentApplicationTokenPair',
  () => ({
    useFrontComponentApplicationTokenPair: () => ({
      loadFrontComponentApplicationTokenPair,
    }),
  }),
);
jest.mock('@/ai-chat/utils/getAiChatModelIdForRequest', () => ({
  getAiChatModelIdForRequest: () => 'model-id',
}));

const key = { threadId: 'thread-id' };
const messagesAtom = aiChatThreadDisplayedMessagesFamilyState.atomFamily(key);
const replyStatusAtom = aiChatThreadReplyStatusFamilyState.atomFamily(key);
const errorAtom = aiChatThreadReplyErrorFamilyState.atomFamily(key);

const PENDING_OUTPUT = { result: { questions: [], status: 'pending' } };
const ANSWERED_OUTPUT = { result: { questions: [], status: 'answered' } };

const readToolOutput = () => {
  const part = jotaiStore.get(messagesAtom)[0].parts[0];

  return isToolUIPart(part) ? part.output : undefined;
};

const Wrapper = ({ children }: { children: ReactNode }) => (
  <JotaiProvider store={jotaiStore}>
    <AiChatTestInstance threadId="thread-id">{children}</AiChatTestInstance>
  </JotaiProvider>
);

const renderAnswerAiChatToolCall = () =>
  renderHook(() => useAnswerAiChatToolCall(), { wrapper: Wrapper }).result
    .current.answerAiChatToolCall;

const answer = async () => {
  const answerAiChatToolCall = renderAnswerAiChatToolCall();
  let isAnswered = false;

  await act(async () => {
    isAnswered = await answerAiChatToolCall({
      toolCallId: 'call-1',
      response: { answers: [] },
      optimisticToolOutput: ANSWERED_OUTPUT,
    });
  });

  return isAnswered;
};

describe('useAnswerAiChatToolCall', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetJotaiStore();
    jotaiStore.set(messagesAtom, [
      {
        id: 'assistant-1',
        role: 'assistant',
        parts: [
          {
            type: 'tool-ask_questions',
            toolCallId: 'call-1',
            state: 'output-available',
            input: { questions: [] },
            output: PENDING_OUTPUT,
          },
        ],
      },
    ]);
  });

  it('answers the tool call and shows the answer in it right away', async () => {
    mutate.mockResolvedValue({ data: { answerToolCall: { streamId: 's' } } });

    expect(await answer()).toBe(true);
    expect(mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          input: {
            threadId: 'thread-id',
            toolCallId: 'call-1',
            response: { answers: [] },
            modelId: 'model-id',
          },
        },
      }),
    );
    expect(readToolOutput()).toEqual(ANSWERED_OUTPUT);
    expect(jotaiStore.get(replyStatusAtom)).toBe('awaiting-first-chunk');
  });

  it('answers a turn an application started with that application token', async () => {
    jotaiStore.set(messagesAtom, [
      {
        id: 'application-prompt',
        role: 'user',
        parts: [],
        metadata: { turnId: 'turn-1', senderApplicationId: 'application-id' },
      },
      {
        id: 'assistant-1',
        role: 'assistant',
        parts: [
          {
            type: 'tool-ask_questions',
            toolCallId: 'call-1',
            state: 'output-available',
            input: { questions: [] },
            output: PENDING_OUTPUT,
          },
        ],
        metadata: { turnId: 'turn-1' },
      },
    ]);
    mutate.mockResolvedValue({ data: { answerToolCall: { streamId: 's' } } });

    expect(await answer()).toBe(true);
    expect(loadFrontComponentApplicationTokenPair).toHaveBeenCalledWith(
      'application-id',
    );
    expect(mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        context: {
          headers: { Authorization: 'Bearer application-access-token' },
        },
      }),
    );
  });

  it('answers a follow-up question of an application turn with that application token', async () => {
    jotaiStore.set(messagesAtom, [
      {
        id: 'application-prompt',
        role: 'user',
        parts: [],
        metadata: { turnId: 'turn-1', senderApplicationId: 'application-id' },
      },
      {
        id: 'assistant-1',
        role: 'assistant',
        parts: [],
        metadata: { turnId: 'turn-1' },
      },
      {
        id: 'assistant-2',
        role: 'assistant',
        parts: [
          {
            type: 'tool-ask_questions',
            toolCallId: 'call-1',
            state: 'output-available',
            input: { questions: [] },
            output: PENDING_OUTPUT,
          },
        ],
        metadata: { turnId: 'turn-2' },
      },
    ]);
    mutate.mockResolvedValue({ data: { answerToolCall: { streamId: 's' } } });

    expect(await answer()).toBe(true);
    expect(loadFrontComponentApplicationTokenPair).toHaveBeenCalledWith(
      'application-id',
    );
  });

  it('answers a turn a person started with their own session', async () => {
    mutate.mockResolvedValue({ data: { answerToolCall: { streamId: 's' } } });

    await answer();

    expect(loadFrontComponentApplicationTokenPair).not.toHaveBeenCalled();
    expect(mutate).toHaveBeenCalledWith(
      expect.objectContaining({ context: undefined }),
    );
  });

  it('clears an earlier credits error and marks credits available once the answer is accepted', async () => {
    jotaiStore.set(
      currentWorkspaceState.atom,
      markWorkspaceCreditsExhausted(mockCurrentWorkspace),
    );
    jotaiStore.set(
      errorAtom,
      createAiChatCodedError(
        'Chat stopped: no more available credits.',
        AiChatErrorCode.CREDITS_EXHAUSTED,
      ),
    );
    mutate.mockResolvedValue({ data: { answerToolCall: { streamId: 's' } } });

    await answer();

    expect(jotaiStore.get(errorAtom)).toBeNull();
    expect(jotaiStore.get(hasReachedCurrentBillingPeriodCapSelector.atom)).toBe(
      false,
    );
  });

  it('expects no stream when the answer resumes a workflow run', async () => {
    mutate.mockResolvedValue({
      data: { answerToolCall: { streamId: null } },
    });

    await answer();

    expect(jotaiStore.get(replyStatusAtom)).toBe('idle');
  });

  it('puts the tool call back as it was when the answer is refused', async () => {
    mutate.mockRejectedValue(new Error('Network down'));

    expect(await answer()).toBe(false);
    expect(readToolOutput()).toEqual(PENDING_OUTPUT);
    expect(jotaiStore.get(replyStatusAtom)).toBe('idle');
    expect(enqueueToast).toHaveBeenCalled();
  });

  it('refetches the conversation instead when the call was already answered elsewhere', async () => {
    mutate.mockRejectedValue(
      new CombinedGraphQLErrors({
        data: null,
        errors: [
          {
            message: 'No longer waiting',
            extensions: { code: 'TOOL_CALL_NOT_PENDING' },
          },
        ],
      }),
    );

    expect(await answer()).toBe(false);
    expect(refetchAiChatThreadMessages).toHaveBeenCalledTimes(1);
    expect(readToolOutput()).toEqual(ANSWERED_OUTPUT);
  });
});
