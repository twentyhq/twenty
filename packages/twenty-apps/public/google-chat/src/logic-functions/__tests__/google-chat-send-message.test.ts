import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { createKvFake } from 'src/__tests__/utils/create-kv-fake';
import { createServiceAccountKey } from 'src/__tests__/utils/create-service-account-key';
import { buildAddedToSpaceEvent } from 'src/__tests__/utils/google-chat-event-fixtures';
import { stubGoogleChatApi } from 'src/__tests__/utils/stub-google-chat-api';
import { GOOGLE_CHAT_CONNECTED_DOMAINS_KV_KEY } from 'src/logic-functions/constants/google-chat-connected-domains-kv-key';
import { googleChatEventHandler } from 'src/logic-functions/google-chat-event-handler';
import { googleChatSendMessageHandler } from 'src/logic-functions/google-chat-send-message';
import { disconnectGoogleChatDomain } from 'src/logic-functions/utils/disconnect-google-chat-domain';

type KvFake = ReturnType<typeof createKvFake>;

const holder = vi.hoisted((): { kv?: KvFake['kv'] } => ({}));

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  kv: new Proxy(
    {},
    {
      get: (_target, property) => Reflect.get(holder.kv ?? {}, property),
    },
  ),
}));

const SPACE_NAME = 'spaces/AAQA7xHX9I8';
const DOMAIN_ID = '10bst6t';

describe('sending a Google Chat message from Twenty', () => {
  let kvFake: KvFake;
  let apiCalls: ReturnType<typeof stubGoogleChatApi>;
  let serviceAccountKeyJson: string;

  beforeAll(async () => {
    serviceAccountKeyJson = (await createServiceAccountKey()).json;
  });

  beforeEach(async () => {
    vi.unstubAllEnvs();
    vi.stubEnv('GOOGLE_CHAT_PROJECT_NUMBER', '1034227096221');
    vi.stubEnv('GOOGLE_CHAT_SERVICE_ACCOUNT_KEY', serviceAccountKeyJson);

    kvFake = createKvFake();
    holder.kv = kvFake.kv;
    apiCalls = stubGoogleChatApi();

    await kvFake.kv.set(GOOGLE_CHAT_CONNECTED_DOMAINS_KV_KEY, [
      {
        domainId: DOMAIN_ID,
        connectedByEmail: undefined,
        connectedAt: '2026-12-15T10:00:00.000Z',
      },
    ]);
    await googleChatEventHandler({ event: buildAddedToSpaceEvent('SPACE') });
  });

  it('sends a message to a space found by its display name', async () => {
    await expect(
      googleChatSendMessageHandler({
        space: 'chat APP test',
        messageText: 'Deal won: *Acme*',
      }),
    ).resolves.toEqual({
      success: true,
      spaceName: SPACE_NAME,
      messageName: expect.stringMatching(
        /^spaces\/AAQA7xHX9I8\/messages\/client-[0-9a-f]{16}-[0-9a-f]{32}$/,
      ),
      threadName: undefined,
    });
    expect(apiCalls).toMatchObject([
      {
        httpMethod: 'POST',
        path: `${SPACE_NAME}/messages`,
        query: { messageId: expect.stringMatching(/^client-[0-9a-f]{16}-/) },
        body: { text: 'Deal won: *Acme*' },
      },
    ]);
  });

  it('replies in a thread of a space found by its ID', async () => {
    const threadName = `${SPACE_NAME}/threads/lmOxKRGgo3c`;

    await googleChatSendMessageHandler({
      space: SPACE_NAME,
      messageText: 'Follow-up',
      threadName,
    });

    expect(apiCalls).toMatchObject([
      {
        query: { messageReplyOption: 'REPLY_MESSAGE_FALLBACK_TO_NEW_THREAD' },
        body: { text: 'Follow-up', thread: { name: threadName } },
      },
    ]);
  });

  it('refuses a space another workspace brought the app into', async () => {
    kvFake.actAsWorkspace('workspace-2');

    await expect(
      googleChatSendMessageHandler({ space: SPACE_NAME, messageText: 'Hi' }),
    ).resolves.toMatchObject({
      success: false,
      error: expect.stringContaining(`No space matches "${SPACE_NAME}"`),
    });
    expect(apiCalls).toEqual([]);
  });

  it('stops reaching a space once its organization is disconnected', async () => {
    await disconnectGoogleChatDomain(DOMAIN_ID);

    await expect(
      googleChatSendMessageHandler({ space: SPACE_NAME, messageText: 'Hi' }),
    ).resolves.toMatchObject({ success: false });
    expect(apiCalls).toEqual([]);
  });

  it('reports the error when Google Chat refuses the message', async () => {
    apiCalls = stubGoogleChatApi({ nextFailureStatuses: [403] });

    await expect(
      googleChatSendMessageHandler({ space: SPACE_NAME, messageText: 'Hi' }),
    ).resolves.toMatchObject({
      success: false,
      error: expect.stringContaining('refused'),
    });
  });
});
