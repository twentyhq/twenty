import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createCoreClientFake } from 'src/__tests__/utils/create-core-client-fake';
import { createKvFake } from 'src/__tests__/utils/create-kv-fake';
import { stubTelegramApi } from 'src/__tests__/utils/stub-telegram-api';
import { recordTelegramUnipileAccountLinkedAt } from 'src/logic-functions/utils/telegram-unipile-account-linked-at-kv.util';
import {
  TELEGRAM_CONNECTED_TEXT,
  TELEGRAM_CONNECTION_FAILED_REASON,
} from 'src/constants/telegram-bot-texts';
import {
  telegramOnConnectHandler,
  telegramOnConnectJobFailureHandler,
} from 'src/logic-functions/telegram-on-connect';
import { telegramOnDisconnectHandler } from 'src/logic-functions/telegram-on-disconnect';

type Connection = {
  id: string;
  name: string;
  handle: string;
  externalAccountId: string | null;
  workspaceMemberId: string | null;
};

const { holder } = vi.hoisted(() => ({
  holder: {
    kv: undefined as ReturnType<typeof createKvFake>['kv'] | undefined,
    client: undefined as
      | ReturnType<typeof createCoreClientFake>['client']
      | undefined,
    connections: [] as Connection[],
    authFailures: [] as { connectionId: string; reason?: string }[],
    removedResources: [] as {
      connectedAccountId: string;
      unipileAccountId: string | null;
    }[],
  },
}));

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  get kv() {
    return holder.kv;
  },
  getConnection: async (id: string) => {
    const connection = holder.connections.find((item) => item.id === id);

    if (!isDefined(connection)) {
      throw new Error('connection not found');
    }

    return connection;
  },
  listConnections: async () => holder.connections,
  listMessageChannels: async () => [],
  createMessageChannel: async () => ({ id: 'channel-id' }),
  reportConnectionAuthFailure: async (failure: {
    connectionId: string;
    reason?: string;
  }) => {
    holder.authFailures.push(failure);
  },
}));

vi.mock('src/unipile/utils/get-unipile-account.util', () => ({
  getUnipileAccount: async (id: string) => ({
    id,
    user_id: UNIPILE_USER_ID_BY_ACCOUNT_ID[id],
  }),
}));

vi.mock(
  'src/logic-functions/utils/get-telegram-channel-identity-or-throw.util',
  () => ({
    getTelegramChannelIdentityOrThrow: async () => ({ handle: 'jane' }),
  }),
);

vi.mock(
  'src/logic-functions/utils/remove-telegram-connection-resources.util',
  () => ({
    removeTelegramConnectionResources: async (resources: {
      connectedAccountId: string;
      unipileAccountId: string | null;
    }) => {
      holder.removedResources.push(resources);
    },
  }),
);

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: vi.fn(function () {
    return holder.client;
  }),
}));

const UNIPILE_USER_ID_BY_ACCOUNT_ID: Record<string, string> = {
  'unipile-jane': '42',
  'unipile-jane-2': '42',
  'unipile-john': '42',
};

const HOOK_PAYLOAD = {
  connectionProviderId: 'provider-id',
  connectionProviderName: 'telegram',
};
const JANE_CONNECTION = {
  id: 'connection-jane',
  name: 'Jane Doe',
  handle: 'jane',
  externalAccountId: 'unipile-jane',
  workspaceMemberId: 'member-jane',
};
const CONTEXT = { workspaceId: 'workspace-1' };

describe('linking a Telegram connection to the bot', () => {
  let kvFake: ReturnType<typeof createKvFake>;
  let coreFake: ReturnType<typeof createCoreClientFake>;
  let telegramCalls: ReturnType<typeof stubTelegramApi>;

  // The callback records the sign-in before core runs onConnect
  const connect = async (connection: Connection = JANE_CONNECTION) => {
    if (isNonEmptyString(connection.externalAccountId)) {
      await recordTelegramUnipileAccountLinkedAt(connection.externalAccountId);
    }

    return telegramOnConnectHandler(
      { ...HOOK_PAYLOAD, connectedAccountId: connection.id },
      CONTEXT,
    );
  };

  const disconnect = (connection: Connection = JANE_CONNECTION) =>
    telegramOnDisconnectHandler({
      ...HOOK_PAYLOAD,
      connectedAccountId: connection.id,
    });

  beforeEach(() => {
    vi.stubEnv('TELEGRAM_BOT_TOKEN', '123:bot-token');
    vi.stubEnv('TELEGRAM_WEBHOOK_SECRET', 'webhook-secret');
    vi.stubEnv(
      'TWENTY_SERVER_ROUTES_URL',
      'https://twenty.example/webhooks/server/registration',
    );
    kvFake = createKvFake();
    coreFake = createCoreClientFake();
    holder.kv = kvFake.kv;
    holder.client = coreFake.client;
    holder.connections = [JANE_CONNECTION];
    holder.authFailures = [];
    holder.removedResources = [];
    telegramCalls = stubTelegramApi();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('registers the webhook, links the account to the member and welcomes them', async () => {
    await expect(connect()).resolves.toEqual({
      botOutcome: 'LINKED',
      messageChannelId: 'channel-id',
    });

    expect(coreFake.state.links).toMatchObject([
      {
        telegramUserId: '42',
        workspaceMemberId: 'member-jane',
        name: 'Jane Doe',
        telegramUsername: 'jane',
      },
    ]);
    expect(telegramCalls).toEqual([
      expect.objectContaining({ method: 'setWebhook' }),
      {
        method: 'sendMessage',
        params: { chat_id: 42, text: TELEGRAM_CONNECTED_TEXT },
      },
    ]);
  });

  it('still syncs when the bot webhook cannot be registered', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.unstubAllGlobals();
    stubTelegramApi({
      failures: {
        setWebhook: [{ error_code: 429, description: 'Too Many Requests' }],
      },
    });

    await expect(connect()).resolves.toEqual({
      botOutcome: 'LINK_FAILED',
      messageChannelId: 'channel-id',
    });
    expect(holder.authFailures).toEqual([]);
    expect(coreFake.state.links).toEqual([]);
    expect(kvFake.serverClaims.has('telegram-user:42')).toBe(false);
  });

  it('asks for a reconnect once the connect job has failed for good', async () => {
    await telegramOnConnectJobFailureHandler({
      payload: { ...HOOK_PAYLOAD, connectedAccountId: JANE_CONNECTION.id },
      error: {
        type: 'RetryableLogicFunctionError',
        message: 'Could not register the Telegram webhook',
      },
      job: { id: 'job-1', attemptsMade: 4 },
    });

    expect(holder.authFailures).toEqual([
      {
        connectionId: JANE_CONNECTION.id,
        reason: TELEGRAM_CONNECTION_FAILED_REASON,
      },
    ]);
  });

  it('keeps the link when the bot is not allowed to message the member', async () => {
    vi.unstubAllGlobals();
    stubTelegramApi({
      failures: {
        sendMessage: [
          {
            error_code: 403,
            description: "Forbidden: bot can't initiate conversation",
          },
        ],
      },
    });

    await expect(connect()).resolves.toMatchObject({ botOutcome: 'LINKED' });
    expect(coreFake.state.links).toHaveLength(1);
  });

  it('syncs without the bot when the account belongs to another workspace', async () => {
    kvFake.actAsWorkspace('workspace-2');
    await kvFake.kv.set('telegram-user:42', null, { scope: 'SERVER' });
    kvFake.actAsWorkspace('workspace-1');

    await expect(connect()).resolves.toEqual({
      botOutcome: 'LINK_CONFLICT',
      messageChannelId: 'channel-id',
    });

    expect(holder.authFailures).toEqual([]);
    expect(coreFake.state.links).toEqual([]);
    expect(telegramCalls.map((call) => call.method)).toEqual(['setWebhook']);

    await disconnect();

    expect(kvFake.serverClaims.get('telegram-user:42')).toBe('workspace-2');
  });

  it('syncs without the bot when another member already holds the account', async () => {
    const johnConnection = {
      ...JANE_CONNECTION,
      id: 'connection-john',
      externalAccountId: 'unipile-john',
      workspaceMemberId: 'member-john',
    };

    holder.connections = [JANE_CONNECTION, johnConnection];
    await connect();

    await expect(connect(johnConnection)).resolves.toEqual({
      botOutcome: 'LINKED_TO_ANOTHER_MEMBER',
      messageChannelId: 'channel-id',
    });
    expect(holder.authFailures).toEqual([]);

    await disconnect(johnConnection);

    expect(coreFake.state.links).toMatchObject([
      { workspaceMemberId: 'member-jane' },
    ]);
    expect(kvFake.serverClaims.has('telegram-user:42')).toBe(true);
  });

  it('removes the link and frees the account when the connection is removed', async () => {
    await connect();

    await expect(disconnect()).resolves.toEqual({ success: true });

    expect(coreFake.state.links).toEqual([]);
    expect(kvFake.serverClaims.has('telegram-user:42')).toBe(false);
    expect(holder.removedResources).toEqual([
      {
        connectedAccountId: 'connection-jane',
        unipileAccountId: 'unipile-jane',
        shouldDeleteMessageChannels: false,
      },
    ]);
  });

  it('registers no webhook and sends no welcome while the bot is not configured', async () => {
    vi.stubEnv('TELEGRAM_BOT_TOKEN', '');

    await expect(connect()).resolves.toMatchObject({ botOutcome: 'LINKED' });

    expect(coreFake.state.links).toHaveLength(1);
    expect(telegramCalls).toEqual([]);
  });

  it('frees a connection made with Log in with Telegram without asking Unipile', async () => {
    const legacyConnection = { ...JANE_CONNECTION, externalAccountId: '42' };

    holder.connections = [legacyConnection];
    await kvFake.kv.set('telegram-user:42', null, { scope: 'SERVER' });
    coreFake.state.links.push({
      id: 'link-jane',
      telegramUserId: '42',
      workspaceMemberId: 'member-jane',
      name: 'Jane Doe',
      telegramUsername: 'jane',
    });

    await disconnect(legacyConnection);

    expect(coreFake.state.links).toEqual([]);
    expect(kvFake.serverClaims.has('telegram-user:42')).toBe(false);
    expect(holder.removedResources).toEqual([
      {
        connectedAccountId: 'connection-jane',
        unipileAccountId: null,
        shouldDeleteMessageChannels: false,
      },
    ]);
  });

  it('moves a member from Log in with Telegram to a new connection without losing the bot link', async () => {
    const legacyConnection = {
      ...JANE_CONNECTION,
      id: 'connection-jane-legacy',
      externalAccountId: '42',
    };

    holder.connections = [legacyConnection, JANE_CONNECTION];
    await kvFake.kv.set('telegram-user:42', null, { scope: 'SERVER' });
    coreFake.state.links.push({
      id: 'link-jane',
      telegramUserId: '42',
      workspaceMemberId: 'member-jane',
      name: 'Jane Doe',
      telegramUsername: 'jane',
    });

    await expect(connect()).resolves.toMatchObject({ botOutcome: 'LINKED' });
    await disconnect(legacyConnection);

    expect(holder.authFailures).toEqual([]);
    expect(coreFake.state.links).toMatchObject([
      { id: 'link-jane', workspaceMemberId: 'member-jane' },
    ]);
    expect(kvFake.serverClaims.has('telegram-user:42')).toBe(true);
  });

  it('keeps the link while the member has another connection to the same account', async () => {
    const secondConnection = {
      ...JANE_CONNECTION,
      id: 'connection-jane-2',
      externalAccountId: 'unipile-jane-2',
    };

    holder.connections = [JANE_CONNECTION, secondConnection];
    await connect();

    await disconnect(secondConnection);

    expect(coreFake.state.links).toMatchObject([
      { workspaceMemberId: 'member-jane' },
    ]);
    expect(kvFake.serverClaims.has('telegram-user:42')).toBe(true);
  });
});
