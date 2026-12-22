import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { createKvFake } from 'src/__tests__/utils/create-kv-fake';
import { createServiceAccountKey } from 'src/__tests__/utils/create-service-account-key';
import { buildAddedToSpaceEvent } from 'src/__tests__/utils/google-chat-event-fixtures';
import { stubGoogleChatApi } from 'src/__tests__/utils/stub-google-chat-api';
import { GOOGLE_CHAT_CONNECTED_DOMAINS_KV_KEY } from 'src/logic-functions/constants/google-chat-connected-domains-kv-key';
import { googleChatEventHandler } from 'src/logic-functions/google-chat-event-handler';
import { googleChatSendMessageHandler } from 'src/logic-functions/google-chat-send-message';
import { googleChatUpdateMessageHandler } from 'src/logic-functions/google-chat-update-message';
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

describe('updating a Google Chat message from Twenty', () => {
  let kvFake: KvFake;
  let sentMessageName: string;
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
    const sentMessage = await googleChatSendMessageHandler({
      space: SPACE_NAME,
      messageText: 'Deal won',
    });

    sentMessageName = sentMessage.success
      ? (sentMessage.messageName ?? '')
      : '';
    apiCalls.length = 0;
  });

  it('refuses a message in its space that another workspace sent', async () => {
    await expect(
      googleChatUpdateMessageHandler({
        messageName: `${SPACE_NAME}/messages/client-0000000000000000-abc`,
        messageText: 'Edited',
      }),
    ).resolves.toMatchObject({
      success: false,
      error: expect.stringContaining('No message matches'),
    });
    expect(apiCalls).toEqual([]);
  });

  it('updates a message in a reachable space', async () => {
    await expect(
      googleChatUpdateMessageHandler({
        messageName: sentMessageName,
        messageText: 'Edited',
      }),
    ).resolves.toEqual({ success: true, messageName: sentMessageName });
    expect(apiCalls).toMatchObject([
      {
        httpMethod: 'PATCH',
        path: sentMessageName,
        query: { updateMask: 'text' },
        body: { text: 'Edited' },
      },
    ]);
  });

  it('refuses a message outside its spaces', async () => {
    await expect(
      googleChatUpdateMessageHandler({
        messageName: 'spaces/AAAAother/messages/abc.abc',
        messageText: 'Edited',
      }),
    ).resolves.toMatchObject({
      success: false,
      error: expect.stringContaining('No message matches'),
    });
    expect(apiCalls).toEqual([]);
  });

  it('refuses a name that is not a message', async () => {
    await expect(
      googleChatUpdateMessageHandler({
        messageName: SPACE_NAME,
        messageText: 'Edited',
      }),
    ).resolves.toMatchObject({ success: false });
    expect(apiCalls).toEqual([]);
  });

  it('stops reaching a message once its organization is disconnected', async () => {
    await disconnectGoogleChatDomain(DOMAIN_ID);

    await expect(
      googleChatUpdateMessageHandler({
        messageName: sentMessageName,
        messageText: 'Edited',
      }),
    ).resolves.toMatchObject({ success: false });
    expect(apiCalls).toEqual([]);
  });
});
