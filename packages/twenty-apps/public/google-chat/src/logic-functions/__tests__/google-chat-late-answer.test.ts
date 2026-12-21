import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { createCoreClientFake } from 'src/__tests__/utils/create-core-client-fake';
import { createServiceAccountKey } from 'src/__tests__/utils/create-service-account-key';
import { stubGoogleChatApi } from 'src/__tests__/utils/stub-google-chat-api';
import { GOOGLE_CHAT_LATE_ANSWER_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { GOOGLE_CHAT_ASSISTANT_DEADLINE_FAILURE_TEXT } from 'src/logic-functions/constants/google-chat-assistant-deadline-failure-text';
import { GOOGLE_CHAT_ASSISTANT_FAILURE_TEXT } from 'src/logic-functions/constants/google-chat-assistant-failure-text';
import { GOOGLE_CHAT_LATE_ANSWER_CHECK_DELAY_MS } from 'src/logic-functions/constants/google-chat-late-answer-check-delay-ms';
import { googleChatLateAnswerHandler } from 'src/logic-functions/google-chat-late-answer';

const { clientHolder, enqueueJobsMock, conversationMock } = vi.hoisted(() => {
  const clientHolder: {
    client?: ReturnType<typeof createCoreClientFake>['client'];
  } = {};

  return {
    clientHolder,
    enqueueJobsMock: vi.fn(),
    conversationMock: vi.fn(),
  };
});

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  enqueueJobs: enqueueJobsMock,
  listConversationMessages: conversationMock,
}));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: vi.fn(function () {
    return clientHolder.client;
  }),
}));

vi.mock('src/logic-functions/utils/fetch-workspace-base-url', () => ({
  fetchWorkspaceBaseUrl: async () => 'https://acme.twenty.example',
}));

const ANSWER = 'You have **3 open deals**.';
const SPACE_NAME = 'spaces/5-V3-aAAAAE';
const REQUEST = {
  id: 'request-1',
  status: 'STILL_RUNNING',
  updatedAt: '2026-12-15T10:00:00.000Z',
};

const conversation = ({
  texts = [],
  chunks = [],
  error = null,
}: {
  texts?: string[];
  chunks?: object[];
  error?: { code: string; message: string } | null;
}) => ({
  messages: [
    { id: 'm1', role: 'user', parts: [{ type: 'text', text: 'prompt' }] },
    ...(texts.length > 0
      ? [
          {
            id: 'm2',
            role: 'assistant',
            parts: [
              { type: 'tool-find_companies' },
              ...texts.map((text) => ({ type: 'text', text })),
            ],
          },
        ]
      : []),
  ],
  streamCatchup: { chunks, maxSeq: chunks.length, error },
});

describe('answering a Google Chat request that outlasted the event handler', () => {
  let coreFake: ReturnType<typeof createCoreClientFake>;
  let apiCalls: ReturnType<typeof stubGoogleChatApi>;
  let serviceAccountKeyJson: string;

  const latePayload = (giveUpAtMilliseconds = Date.now() + 60_000) => ({
    requestId: REQUEST.id,
    replyTarget: { spaceName: SPACE_NAME, threadName: undefined },
    giveUpAtMilliseconds,
  });

  beforeAll(async () => {
    serviceAccountKeyJson = (await createServiceAccountKey()).json;
  });

  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.stubEnv('GOOGLE_CHAT_PROJECT_NUMBER', '1034227096221');
    vi.stubEnv('GOOGLE_CHAT_SERVICE_ACCOUNT_KEY', serviceAccountKeyJson);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    coreFake = createCoreClientFake();
    coreFake.state.requests.push({ ...REQUEST });
    clientHolder.client = coreFake.client;
    apiCalls = stubGoogleChatApi();
    enqueueJobsMock.mockReset();
    conversationMock.mockReset();
  });

  it('checks again later while the run is still streaming', async () => {
    conversationMock.mockResolvedValue(
      conversation({ texts: ['Looking'], chunks: [{ type: 'text-delta' }] }),
    );

    const payload = latePayload();

    await expect(googleChatLateAnswerHandler(payload)).resolves.toEqual({
      outcome: 'STILL_RUNNING',
    });
    expect(enqueueJobsMock).toHaveBeenCalledWith({
      logicFunctionUniversalIdentifier:
        GOOGLE_CHAT_LATE_ANSWER_UNIVERSAL_IDENTIFIER,
      jobs: [{ payload }],
      delayMs: GOOGLE_CHAT_LATE_ANSWER_CHECK_DELAY_MS,
    });
    expect(apiCalls).toEqual([]);
    expect(coreFake.state.requests[0]).toMatchObject({
      status: 'STILL_RUNNING',
    });
  });

  it('sends the answer the run ended with as a new message, once', async () => {
    conversationMock.mockResolvedValue(
      conversation({ texts: ['Let me look that up.', ANSWER] }),
    );

    const outcomes = await Promise.all([
      googleChatLateAnswerHandler(latePayload()),
      googleChatLateAnswerHandler(latePayload()),
    ]);

    expect(outcomes.map(({ outcome }) => outcome).sort()).toEqual([
      'ANSWERED',
      'SKIPPED',
    ]);
    expect(apiCalls).toMatchObject([
      {
        httpMethod: 'POST',
        path: `${SPACE_NAME}/messages`,
        body: { text: ANSWER },
      },
    ]);
    expect(coreFake.state.requests[0]).toMatchObject({
      status: 'DONE',
      responseText: { blocknote: null, markdown: ANSWER },
    });
  });

  it('reports the failure the run ended with', async () => {
    conversationMock.mockResolvedValue(
      conversation({
        error: { code: 'STREAM_EXECUTION_FAILED', message: 'model down' },
      }),
    );

    await expect(googleChatLateAnswerHandler(latePayload())).resolves.toEqual({
      outcome: 'FAILED',
    });
    expect(apiCalls.map((call) => call.body.text)).toEqual([
      GOOGLE_CHAT_ASSISTANT_FAILURE_TEXT,
    ]);
    expect(coreFake.state.requests[0]).toMatchObject({
      status: 'FAILED',
      errorMessage: 'model down',
    });
  });

  it('gives up when the run shows no outcome by the end of the wait', async () => {
    conversationMock.mockResolvedValue(conversation({}));

    await expect(
      googleChatLateAnswerHandler(latePayload(Date.now() - 1)),
    ).resolves.toEqual({ outcome: 'FAILED' });
    expect(enqueueJobsMock).not.toHaveBeenCalled();
    expect(apiCalls.map((call) => call.body.text)).toEqual([
      GOOGLE_CHAT_ASSISTANT_DEADLINE_FAILURE_TEXT,
    ]);
    expect(coreFake.state.requests[0]).toMatchObject({ status: 'FAILED' });
  });

  it('records a failure when Google Chat refuses the answer', async () => {
    conversationMock.mockResolvedValue(conversation({ texts: [ANSWER] }));
    apiCalls = stubGoogleChatApi({ nextFailureStatuses: [403] });

    await expect(googleChatLateAnswerHandler(latePayload())).resolves.toEqual({
      outcome: 'FAILED',
    });
    expect(apiCalls.map((call) => call.body.text)).toEqual([
      ANSWER,
      GOOGLE_CHAT_ASSISTANT_FAILURE_TEXT,
    ]);
    expect(coreFake.state.requests[0]).toMatchObject({ status: 'FAILED' });
  });

  it('checks again later when a token cannot be fetched before the wait ends', async () => {
    conversationMock.mockResolvedValue(conversation({ texts: [ANSWER] }));
    stubGoogleChatApi({ tokenFailure: 'UNREACHABLE' });

    const payload = latePayload();

    await expect(googleChatLateAnswerHandler(payload)).resolves.toEqual({
      outcome: 'STILL_RUNNING',
    });
    expect(enqueueJobsMock).toHaveBeenCalledWith({
      logicFunctionUniversalIdentifier:
        GOOGLE_CHAT_LATE_ANSWER_UNIVERSAL_IDENTIFIER,
      jobs: [{ payload }],
      delayMs: GOOGLE_CHAT_LATE_ANSWER_CHECK_DELAY_MS,
    });
    expect(coreFake.state.requests[0]).toMatchObject({
      status: 'STILL_RUNNING',
    });
  });

  it('checks again later when the run outcome cannot be read', async () => {
    conversationMock.mockRejectedValue(new Error('history unavailable'));

    await expect(googleChatLateAnswerHandler(latePayload())).resolves.toEqual({
      outcome: 'STILL_RUNNING',
    });
    expect(enqueueJobsMock).toHaveBeenCalledTimes(1);
  });

  it('checks again later when the request cannot be claimed', async () => {
    conversationMock.mockResolvedValue(conversation({ texts: [ANSWER] }));
    vi.spyOn(coreFake.client, 'mutation').mockRejectedValueOnce(
      new Error('core api unavailable'),
    );

    const payload = latePayload();

    await expect(googleChatLateAnswerHandler(payload)).resolves.toEqual({
      outcome: 'STILL_RUNNING',
    });
    expect(enqueueJobsMock).toHaveBeenCalledTimes(1);
    expect(apiCalls).toEqual([]);

    await expect(googleChatLateAnswerHandler(payload)).resolves.toEqual({
      outcome: 'ANSWERED',
    });
  });

  it('stops checking when a token still cannot be fetched after the wait ended', async () => {
    conversationMock.mockResolvedValue(conversation({ texts: [ANSWER] }));
    stubGoogleChatApi({ tokenFailure: 'UNREACHABLE' });

    await expect(
      googleChatLateAnswerHandler(latePayload(Date.now() - 1)),
    ).rejects.toThrow('the request did not reach Google');
    expect(enqueueJobsMock).not.toHaveBeenCalled();
    expect(coreFake.state.requests[0]).toMatchObject({
      status: 'STILL_RUNNING',
    });
  });
});
