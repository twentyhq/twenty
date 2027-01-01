import { beforeEach, describe, expect, it, vi } from 'vitest';

import { stubGoogleChatApi } from 'src/__tests__/utils/stub-google-chat-api';
import { GOOGLE_CHAT_STREAM_PROGRESS_TEXT_MAX_LENGTH } from 'src/logic-functions/constants/google-chat-stream-progress-text-max-length';
import { commitGoogleChatStreamMessage } from 'src/logic-functions/utils/commit-google-chat-stream-message';
import { deleteGoogleChatStreamMessage } from 'src/logic-functions/utils/delete-google-chat-stream-message';
import { startGoogleChatStreamMessage } from 'src/logic-functions/utils/start-google-chat-stream-message';
import { updateGoogleChatStreamProgress } from 'src/logic-functions/utils/update-google-chat-stream-progress';

const SPACE_NAME = 'spaces/5-V3-aAAAAE';
const STREAM_NAME = `${SPACE_NAME}/streamMessages/reply-1`;

describe('streaming a Google Chat reply', () => {
  let apiCalls: ReturnType<typeof stubGoogleChatApi>;

  const start = (progressText = 'Working on it…') =>
    startGoogleChatStreamMessage({
      accessToken: 'access-token',
      spaceName: SPACE_NAME,
      referencedMessageName: `${SPACE_NAME}/messages/question`,
      progressText,
    });

  beforeEach(() => {
    vi.unstubAllGlobals();
    apiCalls = stubGoogleChatApi();
  });

  it('starts a stream as a reply to a message and keeps the token to write with', async () => {
    expect(await start()).toEqual({ name: STREAM_NAME, chunkToken: 'token-1' });
    expect(apiCalls).toEqual([
      {
        httpMethod: 'POST',
        path: `${SPACE_NAME}/streamMessages`,
        query: {},
        body: {
          referencedMessage: `${SPACE_NAME}/messages/question`,
          progressText: 'Working on it…',
          markupSyntax: 'MARKUP_SYNTAX_MARKDOWN',
        },
      },
    ]);
  });

  it('cuts a status that is longer than Google Chat shows', async () => {
    await start('a'.repeat(GOOGLE_CHAT_STREAM_PROGRESS_TEXT_MAX_LENGTH + 10));

    expect(apiCalls[0].body.progressText).toHaveLength(
      GOOGLE_CHAT_STREAM_PROGRESS_TEXT_MAX_LENGTH,
    );
  });

  it('fails when Google Chat refuses the stream, as it does in an unthreaded space', async () => {
    apiCalls = stubGoogleChatApi({ nextFailureStatuses: [400] });

    await expect(start()).rejects.toThrow('refused');
  });

  it('changes the status with the last token and hands back the next one', async () => {
    const streamMessage = await start();

    expect(
      await updateGoogleChatStreamProgress({
        accessToken: 'access-token',
        streamMessage,
        progressText: 'Looking up companies…',
      }),
    ).toEqual({ name: STREAM_NAME, chunkToken: 'token-2' });
    expect(apiCalls[1]).toEqual({
      httpMethod: 'PATCH',
      path: STREAM_NAME,
      query: { updateMask: 'progressText' },
      body: {
        nextChunkToken: 'token-1',
        progressText: 'Looking up companies…',
      },
    });
  });

  it('turns the stream into a message that holds the answer', async () => {
    await commitGoogleChatStreamMessage({
      accessToken: 'access-token',
      streamMessage: await start(),
      text: 'You have **3 open deals**.',
    });

    expect(apiCalls[1]).toEqual({
      httpMethod: 'POST',
      path: `${STREAM_NAME}:commit`,
      query: {},
      body: {
        chunkToken: 'token-1',
        streamContentChunks: [{ text: 'You have **3 open deals**.' }],
      },
    });
  });

  it('discards a stream', async () => {
    await deleteGoogleChatStreamMessage({
      accessToken: 'access-token',
      streamMessageName: STREAM_NAME,
    });

    expect(apiCalls).toEqual([
      { httpMethod: 'DELETE', path: STREAM_NAME, query: {}, body: {} },
    ]);
  });
});
