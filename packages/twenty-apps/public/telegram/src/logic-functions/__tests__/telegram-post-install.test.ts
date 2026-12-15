import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { stubTelegramApi } from 'src/__tests__/utils/stub-telegram-api';
import { TELEGRAM_CONNECTION_LEGACY_LOGIN_REASON } from 'src/logic-functions/constants/telegram-connection-legacy-login-reason';

const mocks = vi.hoisted(() => ({
  listConnections: vi.fn(),
  reportConnectionAuthFailure: vi.fn(),
}));

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  listConnections: mocks.listConnections,
  reportConnectionAuthFailure: mocks.reportConnectionAuthFailure,
}));

const { telegramPostInstallHandler } =
  await import('src/logic-functions/telegram-post-install');

describe('installing or upgrading the Telegram app', () => {
  let telegramCalls: ReturnType<typeof stubTelegramApi>;

  beforeEach(() => {
    vi.stubEnv('TELEGRAM_BOT_TOKEN', '123:bot-token');
    vi.stubEnv('TELEGRAM_WEBHOOK_SECRET', 'webhook-secret');
    vi.stubEnv(
      'TWENTY_SERVER_ROUTES_URL',
      'https://twenty.example/webhooks/server/registration',
    );
    telegramCalls = stubTelegramApi();
    vi.clearAllMocks();
    mocks.listConnections.mockResolvedValue([]);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('registers the webhook again with the update types this version handles', async () => {
    await telegramPostInstallHandler();

    expect(telegramCalls).toEqual([
      {
        method: 'setWebhook',
        params: expect.objectContaining({
          secret_token: 'webhook-secret',
          allowed_updates: ['message', 'my_chat_member', 'callback_query'],
        }),
      },
    ]);
  });

  it('fails when Telegram refuses the webhook, so the job is retried', async () => {
    vi.unstubAllGlobals();
    stubTelegramApi({
      failures: {
        setWebhook: [{ error_code: 429, description: 'Too Many Requests' }],
      },
    });

    await expect(telegramPostInstallHandler()).rejects.toThrow();
  });

  it('asks members connected with Log in with Telegram to reconnect through Unipile', async () => {
    mocks.listConnections.mockResolvedValue([
      { id: 'legacy-connection', externalAccountId: '42', authFailedAt: null },
      {
        id: 'flagged-legacy-connection',
        externalAccountId: '43',
        authFailedAt: '2026-12-01T00:00:00.000Z',
      },
      {
        id: 'unipile-connection',
        externalAccountId: 'acc_1',
        authFailedAt: null,
      },
    ]);

    await expect(telegramPostInstallHandler()).resolves.toEqual({
      flaggedLegacyConnectionCount: 1,
    });
    expect(mocks.reportConnectionAuthFailure).toHaveBeenCalledExactlyOnceWith({
      connectionId: 'legacy-connection',
      reason: TELEGRAM_CONNECTION_LEGACY_LOGIN_REASON,
    });
  });

  it('leaves the webhook alone while the bot is not configured', async () => {
    vi.stubEnv('TELEGRAM_BOT_TOKEN', '');

    await telegramPostInstallHandler();

    expect(telegramCalls).toEqual([]);
  });
});
