import { beforeEach, describe, expect, it, vi } from 'vitest';

import { stubGoogleChatApi } from 'src/__tests__/utils/stub-google-chat-api';
import { type GoogleChatReply } from 'src/logic-functions/types/google-chat-reply.type';
import { postGoogleChatReply } from 'src/logic-functions/utils/post-google-chat-reply';

const SPACE_NAME = 'spaces/5-V3-aAAAAE';
const STREAM_MESSAGE_NAME = `${SPACE_NAME}/streamMessages/stream`;

const REPLY: GoogleChatReply = {
  accessToken: 'access-token',
  replyTarget: { spaceName: SPACE_NAME, threadName: undefined },
  placeholderMessageName: undefined,
  streamMessage: { name: STREAM_MESSAGE_NAME, chunkToken: 'token-0' },
};

describe('posting a reply to Google Chat', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  it('commits the stream the reply started', async () => {
    const apiCalls = stubGoogleChatApi();

    await postGoogleChatReply({ ...REPLY, text: 'Done.' });

    expect(apiCalls).toEqual([
      {
        httpMethod: 'POST',
        path: `${STREAM_MESSAGE_NAME}:commit`,
        query: {},
        body: {
          chunkToken: 'token-0',
          streamContentChunks: [{ text: 'Done.' }],
        },
      },
    ]);
  });

  it('discards a stream it cannot commit and sends a new message', async () => {
    const apiCalls = stubGoogleChatApi({ nextFailureStatuses: [400] });

    await postGoogleChatReply({ ...REPLY, text: 'Done.' });

    expect(
      apiCalls.map(({ httpMethod, path }) => `${httpMethod} ${path}`),
    ).toEqual([
      `POST ${STREAM_MESSAGE_NAME}:commit`,
      `DELETE ${STREAM_MESSAGE_NAME}`,
      `POST ${SPACE_NAME}/messages`,
    ]);
    expect(apiCalls[2].body).toEqual({ text: 'Done.' });
  });

  it('still sends a new message when the stream cannot be discarded either', async () => {
    const apiCalls = stubGoogleChatApi({ nextFailureStatuses: [400, 404] });

    await postGoogleChatReply({ ...REPLY, text: 'Done.' });

    expect(apiCalls[2]).toMatchObject({
      httpMethod: 'POST',
      path: `${SPACE_NAME}/messages`,
    });
  });
});
