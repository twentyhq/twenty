import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { stubGoogleChatApi } from 'src/__tests__/utils/stub-google-chat-api';
import { GOOGLE_CHAT_ASSISTANT_STATUS_POLL_INTERVAL_MS } from 'src/logic-functions/constants/google-chat-assistant-status-poll-interval-ms';
import { startGoogleChatAssistantStatusUpdates } from 'src/logic-functions/utils/start-google-chat-assistant-status-updates';

const { conversationMock } = vi.hoisted(() => ({ conversationMock: vi.fn() }));

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  listConversationMessages: conversationMock,
}));

const PLACEHOLDER_MESSAGE_NAME = 'spaces/5-V3-aAAAAE/messages/placeholder';

const streamingToolCalls = (...toolNames: string[]) => ({
  messages: [],
  streamCatchup: {
    chunks: toolNames.map((toolName) => ({
      type: 'tool-input-available',
      toolName,
      input: {},
    })),
    maxSeq: toolNames.length,
    error: null,
  },
});

describe('showing what the agent is doing in Google Chat', () => {
  let apiCalls: ReturnType<typeof stubGoogleChatApi>;

  const start = (placeholderMessageName: string | undefined) =>
    startGoogleChatAssistantStatusUpdates({
      accessToken: 'access-token',
      placeholderMessageName,
      requestId: 'request-1',
    });

  const waitForNextPoll = () =>
    vi.advanceTimersByTimeAsync(GOOGLE_CHAT_ASSISTANT_STATUS_POLL_INTERVAL_MS);

  const sentTexts = () => apiCalls.map((call) => call.body.text);

  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    apiCalls = stubGoogleChatApi();
    conversationMock.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('writes a status only when the agent moves on to something else', async () => {
    const stop = start(PLACEHOLDER_MESSAGE_NAME);

    conversationMock.mockResolvedValue(streamingToolCalls());
    await waitForNextPoll();
    conversationMock.mockResolvedValue(
      streamingToolCalls('find_many_companies'),
    );
    await waitForNextPoll();
    await waitForNextPoll();
    conversationMock.mockResolvedValue(
      streamingToolCalls('find_many_companies', 'update_one_company'),
    );
    await waitForNextPoll();
    await stop();

    expect(conversationMock).toHaveBeenCalledTimes(4);
    expect(apiCalls).toEqual([
      {
        httpMethod: 'PATCH',
        path: PLACEHOLDER_MESSAGE_NAME,
        query: { updateMask: 'text' },
        body: { text: '_Looking up companies…_' },
      },
      expect.objectContaining({ body: { text: '_Updating one company…_' } }),
    ]);
  });

  it('keeps going when Google Chat refuses a status', async () => {
    apiCalls = stubGoogleChatApi({ nextFailureStatuses: [403] });

    const stop = start(PLACEHOLDER_MESSAGE_NAME);

    conversationMock.mockResolvedValue(
      streamingToolCalls('find_many_companies'),
    );
    await waitForNextPoll();
    conversationMock.mockResolvedValue(streamingToolCalls('search_records'));
    await waitForNextPoll();
    await stop();

    expect(sentTexts()).toEqual([
      '_Looking up companies…_',
      '_Searching records…_',
    ]);
  });

  it('writes nothing once stopped, even when a read was under way', async () => {
    const stop = start(PLACEHOLDER_MESSAGE_NAME);
    let finishRead: (value: unknown) => void = () => undefined;

    conversationMock.mockReturnValue(
      new Promise((resolve) => {
        finishRead = resolve;
      }),
    );
    await waitForNextPoll();
    await stop();
    finishRead(streamingToolCalls('find_many_companies'));
    await waitForNextPoll();
    await waitForNextPoll();

    expect(conversationMock).toHaveBeenCalledTimes(1);
    expect(apiCalls).toEqual([]);
  });

  it('stops looking when the progress cannot be read', async () => {
    const stop = start(PLACEHOLDER_MESSAGE_NAME);

    conversationMock.mockRejectedValue(new Error('forbidden'));
    await waitForNextPoll();
    await waitForNextPoll();
    await stop();

    expect(conversationMock).toHaveBeenCalledTimes(1);
    expect(apiCalls).toEqual([]);
  });

  it('does not look at the agent without a placeholder to update', async () => {
    const stop = start(undefined);

    await waitForNextPoll();
    await stop();

    expect(conversationMock).not.toHaveBeenCalled();
  });
});
