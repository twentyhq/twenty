import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { createKvFake } from 'src/__tests__/utils/create-kv-fake';
import { createServiceAccountKey } from 'src/__tests__/utils/create-service-account-key';
import {
  buildAddedToSpaceEvent,
  buildMentionEvent,
  buildRemovedFromSpaceEvent,
} from 'src/__tests__/utils/google-chat-event-fixtures';
import { stubGoogleChatApi } from 'src/__tests__/utils/stub-google-chat-api';
import { GOOGLE_CHAT_CONNECTED_DOMAINS_KV_KEY } from 'src/logic-functions/constants/google-chat-connected-domains-kv-key';
import { GOOGLE_CHAT_KNOWN_SPACES_KV_KEY } from 'src/logic-functions/constants/google-chat-known-spaces-kv-key';
import { googleChatEventHandler } from 'src/logic-functions/google-chat-event-handler';
import { googleChatListSpacesHandler } from 'src/logic-functions/google-chat-list-spaces';
import { disconnectGoogleChatDomain } from 'src/logic-functions/utils/disconnect-google-chat-domain';
import { readGoogleChatKnownSpaces } from 'src/logic-functions/utils/read-google-chat-known-spaces';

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
const SPACE_DISPLAY_NAME = 'Chat app test';
const DOMAIN_ID = '10bst6t';

describe('Google Chat spaces a workspace can reach', () => {
  let kvFake: KvFake;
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
    stubGoogleChatApi();

    await kvFake.kv.set(GOOGLE_CHAT_CONNECTED_DOMAINS_KV_KEY, [
      {
        domainId: DOMAIN_ID,
        connectedByEmail: undefined,
        connectedAt: '2026-12-15T10:00:00.000Z',
      },
    ]);
    await googleChatEventHandler({ event: buildAddedToSpaceEvent('SPACE') });
  });

  it('lists the spaces the app was added to', async () => {
    await expect(googleChatListSpacesHandler()).resolves.toEqual({
      success: true,
      spaces: [{ spaceName: SPACE_NAME, displayName: SPACE_DISPLAY_NAME }],
      count: 1,
    });
  });

  it('does not list a direct message with the app', async () => {
    kvFake.actAsWorkspace('workspace-2');

    await googleChatEventHandler({
      event: buildAddedToSpaceEvent('DIRECT_MESSAGE'),
    });

    await expect(googleChatListSpacesHandler()).resolves.toMatchObject({
      spaces: [],
    });
  });

  it('stops listing a space the app was removed from', async () => {
    await expect(
      googleChatEventHandler({ event: buildRemovedFromSpaceEvent() }),
    ).resolves.toEqual({ outcome: 'SPACE_FORGOTTEN' });

    await expect(googleChatListSpacesHandler()).resolves.toMatchObject({
      spaces: [],
      count: 0,
    });
  });

  it('keeps the other spaces when the app is removed from one', async () => {
    const otherSpace = {
      spaceName: 'spaces/AAQAkeptSpace',
      displayName: 'Kept space',
      domainId: DOMAIN_ID,
    };

    await kvFake.kv.set(GOOGLE_CHAT_KNOWN_SPACES_KV_KEY, [
      ...(await readGoogleChatKnownSpaces()),
      otherSpace,
    ]);
    await googleChatEventHandler({ event: buildRemovedFromSpaceEvent() });

    await expect(googleChatListSpacesHandler()).resolves.toMatchObject({
      spaces: [
        {
          spaceName: otherSpace.spaceName,
          displayName: otherSpace.displayName,
        },
      ],
      count: 1,
    });
  });

  it('lists a space again once the app is mentioned there after a removal', async () => {
    await googleChatEventHandler({ event: buildRemovedFromSpaceEvent() });
    await googleChatEventHandler({ event: buildMentionEvent('help') });

    await expect(googleChatListSpacesHandler()).resolves.toMatchObject({
      spaces: [{ spaceName: SPACE_NAME, displayName: SPACE_DISPLAY_NAME }],
    });
  });

  it('stops listing a space once its organization is disconnected', async () => {
    await disconnectGoogleChatDomain(DOMAIN_ID);

    await expect(googleChatListSpacesHandler()).resolves.toMatchObject({
      spaces: [],
    });
  });
});
