import { Response } from 'twenty-sdk/logic-function';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createCoreClientFake } from 'src/__tests__/utils/create-core-client-fake';
import { createKvFake } from 'src/__tests__/utils/create-kv-fake';
import { stubTelegramApi } from 'src/__tests__/utils/stub-telegram-api';
import {
  TELEGRAM_BOT_UNLINKED_TEXT,
  TELEGRAM_CONNECTED_TEXT,
  TELEGRAM_DISCONNECTED_TEXT,
  TELEGRAM_NOT_CONNECTED_TEXT,
} from 'src/constants/telegram-bot-texts';
import { telegramUpdateHandler } from 'src/logic-functions/telegram-update-handler';
import { telegramUpdatesResolverHandler } from 'src/logic-functions/telegram-updates-resolver';
import { type TelegramUpdate } from 'src/logic-functions/types/telegram-update.type';
import { type TelegramUpdatesDispatchPayload } from 'src/logic-functions/types/telegram-updates-dispatch-payload.type';

const { kvHolder, clientHolder, connectionsHolder } = vi.hoisted(() => {
  const kvHolder: { kv?: ReturnType<typeof createKvFake>['kv'] } = {};
  const clientHolder: {
    client?: ReturnType<typeof createCoreClientFake>['client'];
  } = {};
  const connectionsHolder: {
    connections: {
      id: string;
      externalAccountId: string;
      workspaceMemberId?: string;
      authFailedAt: string | null;
    }[];
    authFailures: { connectionId: string; reason?: string }[];
    isListingFailing: boolean;
  } = { connections: [], authFailures: [], isListingFailing: false };

  return { kvHolder, clientHolder, connectionsHolder };
});

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  get kv() {
    return kvHolder.kv;
  },
  listConnections: async () => {
    if (connectionsHolder.isListingFailing) {
      throw new Error('Could not list the connections');
    }

    return connectionsHolder.connections;
  },
  reportConnectionAuthFailure: async (failure: {
    connectionId: string;
    reason?: string;
  }) => {
    connectionsHolder.authFailures.push(failure);
  },
}));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: vi.fn(function () {
    return clientHolder.client;
  }),
}));

const WEBHOOK_SECRET = 'webhook-secret';
const TELEGRAM_USER = { id: 42, first_name: 'Ada', last_name: 'Lovelace' };
const NOW = new Date('2026-11-24T10:00:00.000Z');

const buildMessageUpdate = (text: string): TelegramUpdate => ({
  update_id: 1,
  message: {
    message_id: 1,
    chat: { id: TELEGRAM_USER.id, type: 'private' },
    from: TELEGRAM_USER,
    text,
  },
});

const isDispatch = (
  result: unknown,
): result is {
  workspaceId: string;
  targetLogicFunctionUniversalIdentifier: string;
  payload: TelegramUpdatesDispatchPayload;
} => !(result instanceof Response);

describe('routing Telegram updates', () => {
  let kvFake: ReturnType<typeof createKvFake>;
  let coreFake: ReturnType<typeof createCoreClientFake>;
  let telegramCalls: ReturnType<typeof stubTelegramApi>;

  const resolve = (update: TelegramUpdate, secret = WEBHOOK_SECRET) =>
    telegramUpdatesResolverHandler({
      headers: { 'x-telegram-bot-api-secret-token': secret },
      body: update,
    });

  const deliver = async (update: TelegramUpdate) => {
    const resolved = await resolve(update);

    if (!isDispatch(resolved)) {
      return { resolved };
    }

    kvFake.actAsWorkspace(resolved.workspaceId);

    return {
      resolved,
      handled: await telegramUpdateHandler(resolved.payload),
    };
  };

  const linkAccount = async () => {
    await kvFake.kv.set('telegram-user:42', null, { scope: 'SERVER' });
    await kvFake.kv.set('telegram-bot-user:connection-ada', '42');
    coreFake.state.links.push({
      id: 'link-1',
      telegramUserId: '42',
      workspaceMemberId: 'member-1',
    });
  };

  const sentTexts = () =>
    telegramCalls
      .filter((call) => call.method === 'sendMessage')
      .map((call) => call.params.text);

  const lastSentText = () => sentTexts().pop();

  const removeAdaConnections = async () => {
    await kvFake.kv.delete('telegram-bot-user:connection-ada');
    connectionsHolder.connections = connectionsHolder.connections.filter(
      (connection) => connection.id === 'connection-other',
    );
  };

  beforeEach(() => {
    vi.useFakeTimers({ now: NOW });
    vi.stubEnv('TELEGRAM_BOT_TOKEN', '123:bot-token');
    vi.stubEnv('TELEGRAM_WEBHOOK_SECRET', WEBHOOK_SECRET);

    kvFake = createKvFake();
    coreFake = createCoreClientFake();
    kvHolder.kv = kvFake.kv;
    clientHolder.client = coreFake.client;
    connectionsHolder.connections = [
      {
        id: 'connection-ada',
        externalAccountId: 'unipile-ada',
        workspaceMemberId: 'member-1',
        authFailedAt: null,
      },
      {
        id: 'connection-ada-flagged',
        externalAccountId: '42',
        authFailedAt: NOW.toISOString(),
      },
      { id: 'connection-other', externalAccountId: '7', authFailedAt: null },
    ];
    connectionsHolder.authFailures = [];
    connectionsHolder.isListingFailing = false;
    telegramCalls = stubTelegramApi();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('routes a message to the workspace that claimed its sender', async () => {
    await linkAccount();

    const { resolved, handled } = await deliver(buildMessageUpdate('/help'));

    expect(resolved).toMatchObject({ workspaceId: 'workspace-1' });
    expect(handled).toEqual({ outcome: 'CONNECTED' });
  });

  it('removes the bot link on /disconnect, keeps the connection syncing and links it again on /start', async () => {
    await linkAccount();

    const { handled } = await deliver(buildMessageUpdate('/disconnect'));

    expect(handled).toEqual({ outcome: 'DISCONNECTED' });
    expect(coreFake.state.links).toEqual([]);
    expect(lastSentText()).toBe(TELEGRAM_DISCONNECTED_TEXT);
    expect(connectionsHolder.authFailures).toEqual([]);

    expect((await deliver(buildMessageUpdate('hello'))).handled).toEqual({
      outcome: 'NOT_CONNECTED',
    });
    expect(lastSentText()).toBe(TELEGRAM_BOT_UNLINKED_TEXT);

    expect((await deliver(buildMessageUpdate('/start'))).handled).toEqual({
      outcome: 'RELINKED',
    });
    expect(lastSentText()).toBe(TELEGRAM_CONNECTED_TEXT);
    expect(coreFake.state.links).toMatchObject([
      { telegramUserId: '42', workspaceMemberId: 'member-1' },
    ]);
  });

  it('stops routing an account no connection holds once it sends /disconnect', async () => {
    await linkAccount();
    await removeAdaConnections();

    await deliver(buildMessageUpdate('/disconnect'));

    expect((await deliver(buildMessageUpdate('hello'))).resolved).toEqual(
      new Response(
        {
          method: 'sendMessage',
          chat_id: 42,
          text: TELEGRAM_NOT_CONNECTED_TEXT,
        },
        { headers: { 'content-type': 'application/json' } },
      ),
    );
  });

  it('still disconnects and replies when the connections cannot be read', async () => {
    await linkAccount();
    connectionsHolder.isListingFailing = true;
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    const { handled } = await deliver(buildMessageUpdate('/disconnect'));

    expect(handled).toEqual({ outcome: 'DISCONNECTED' });
    expect(coreFake.state.links).toEqual([]);
    expect(lastSentText()).toBe(TELEGRAM_DISCONNECTED_TEXT);
  });

  it('answers a rating tapped by an account no workspace claims', async () => {
    const { resolved } = await deliver({
      callback_query: {
        id: 'callback-1',
        from: TELEGRAM_USER,
        data: 'feedback:POSITIVE:request-1',
      },
    });

    expect(resolved).toEqual(
      new Response(
        {
          method: 'answerCallbackQuery',
          callback_query_id: 'callback-1',
          text: TELEGRAM_NOT_CONNECTED_TEXT,
        },
        { headers: { 'content-type': 'application/json' } },
      ),
    );
    expect(telegramCalls).toEqual([]);
  });

  it('answers a tap on a button it does not know, without a notice', async () => {
    const { resolved } = await deliver({
      callback_query: {
        id: 'callback-1',
        from: TELEGRAM_USER,
        data: 'other:POSITIVE:request-1',
      },
    });

    expect(resolved).toEqual(
      new Response(
        { method: 'answerCallbackQuery', callback_query_id: 'callback-1' },
        { headers: { 'content-type': 'application/json' } },
      ),
    );
    expect(telegramCalls).toEqual([]);
  });

  it('removes the link without replying when the user blocks the bot', async () => {
    await linkAccount();

    const messageCount = sentTexts().length;
    const { handled } = await deliver({
      my_chat_member: {
        chat: { id: 42, type: 'private' },
        from: TELEGRAM_USER,
        new_chat_member: { status: 'kicked' },
      },
    });

    expect(handled).toEqual({ outcome: 'DISCONNECTED' });
    expect(coreFake.state.links).toEqual([]);
    expect(sentTexts()).toHaveLength(messageCount);
    expect(connectionsHolder.authFailures).toEqual([]);
  });

  it('frees an account whose link went away with its member', async () => {
    await linkAccount();
    await removeAdaConnections();
    coreFake.state.links = [];

    const { handled } = await deliver(buildMessageUpdate('hello'));

    expect(handled).toEqual({ outcome: 'NOT_CONNECTED' });
    expect(lastSentText()).toBe(TELEGRAM_NOT_CONNECTED_TEXT);
    expect(connectionsHolder.authFailures).toEqual([]);
    expect(
      (await deliver(buildMessageUpdate('hello'))).resolved,
    ).toBeInstanceOf(Response);
  });

  it('rejects an update that does not carry the webhook secret', async () => {
    await expect(
      resolve(buildMessageUpdate('hello'), 'wrong-secret'),
    ).resolves.toEqual(
      new Response({ error: 'Unauthorized' }, { status: 401 }),
    );
  });
});
