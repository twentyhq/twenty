import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { stubGoogleChatApi } from 'src/__tests__/utils/stub-google-chat-api';
import { GOOGLE_CHAT_ASSISTANT_STATUS_POLL_INTERVAL_MS } from 'src/logic-functions/constants/google-chat-assistant-status-poll-interval-ms';
import { type GoogleChatReply } from 'src/logic-functions/types/google-chat-reply.type';
import { startGoogleChatAssistantStatusUpdates } from 'src/logic-functions/utils/start-google-chat-assistant-status-updates';

const { conversationMock, kvGetMock } = vi.hoisted(() => ({
  conversationMock: vi.fn(),
  kvGetMock: vi.fn(),
}));

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  listConversationMessages: conversationMock,
  kv: { get: kvGetMock, delete: async () => true },
}));

const PLACEHOLDER_MESSAGE_NAME = 'spaces/5-V3-aAAAAE/messages/placeholder';
const STREAM_MESSAGE_NAME = 'spaces/5-V3-aAAAAE/streamMessages/stream';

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
  const onStopRequested = vi.fn();

  const buildReply = ({
    placeholderMessageName,
    streamMessage,
  }: Partial<
    Pick<GoogleChatReply, 'placeholderMessageName' | 'streamMessage'>
  >): GoogleChatReply => ({
    accessToken: 'access-token',
    replyTarget: { spaceName: 'spaces/5-V3-aAAAAE', threadName: undefined },
    placeholderMessageName,
    streamMessage,
  });

  const start = (placeholderMessageName: string | undefined) =>
    startGoogleChatAssistantStatusUpdates({
      reply: buildReply({ placeholderMessageName }),
      requestId: 'request-1',
      onStopRequested,
    });

  const waitForNextPoll = () =>
    vi.advanceTimersByTimeAsync(GOOGLE_CHAT_ASSISTANT_STATUS_POLL_INTERVAL_MS);

  const sentTexts = () => apiCalls.map((call) => call.body.text);

  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    apiCalls = stubGoogleChatApi();
    conversationMock.mockReset();
    kvGetMock.mockReset();
    onStopRequested.mockReset();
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

  it('writes the status of a stream with the token of the last write', async () => {
    const reply = buildReply({
      streamMessage: { name: STREAM_MESSAGE_NAME, chunkToken: 'token-0' },
    });
    const stop = startGoogleChatAssistantStatusUpdates({
      reply,
      requestId: 'request-1',
      onStopRequested,
    });

    conversationMock.mockResolvedValue(
      streamingToolCalls('find_many_companies'),
    );
    await waitForNextPoll();
    conversationMock.mockResolvedValue(streamingToolCalls('search_records'));
    await waitForNextPoll();
    await stop();

    expect(apiCalls).toEqual([
      {
        httpMethod: 'PATCH',
        path: STREAM_MESSAGE_NAME,
        query: { updateMask: 'progressText' },
        body: {
          nextChunkToken: 'token-0',
          progressText: 'Looking up companies…',
        },
      },
      expect.objectContaining({
        body: { nextChunkToken: 'token-1', progressText: 'Searching records…' },
      }),
    ]);
    expect(reply.streamMessage?.chunkToken).toBe('token-2');
  });

  it('says so once when the member stops the stream, and writes no more status', async () => {
    const stop = startGoogleChatAssistantStatusUpdates({
      reply: buildReply({
        streamMessage: { name: STREAM_MESSAGE_NAME, chunkToken: 'token-0' },
      }),
      requestId: 'request-1',
      onStopRequested,
    });

    kvGetMock.mockResolvedValue(true);
    conversationMock.mockResolvedValue(
      streamingToolCalls('find_many_companies'),
    );
    await waitForNextPoll();
    await waitForNextPoll();
    await stop();

    expect(kvGetMock).toHaveBeenCalledWith(
      `stopped-stream:${STREAM_MESSAGE_NAME}`,
    );
    expect(onStopRequested).toHaveBeenCalledTimes(1);
    expect(apiCalls).toEqual([]);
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

  it('does not look at the agent without a reply to update', async () => {
    const stop = start(undefined);

    await waitForNextPoll();
    await stop();

    expect(conversationMock).not.toHaveBeenCalled();
  });
});
