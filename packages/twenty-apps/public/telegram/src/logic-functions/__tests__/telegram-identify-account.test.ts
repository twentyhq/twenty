import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { telegramIdentifyAccountHandler } from 'src/logic-functions/telegram-identify-account';

const buildIdToken = (claims: Record<string, unknown>): string =>
  [
    'header',
    Buffer.from(JSON.stringify(claims)).toString('base64url'),
    'signature',
  ].join('.');

const identify = (idToken: string | undefined) =>
  telegramIdentifyAccountHandler({ idToken });

const TELEGRAM_CLAIMS = {
  iss: 'https://oauth.telegram.org',
  aud: '9252640884',
  id: 987654321,
  name: 'Jane Doe',
};

describe('identifying the Telegram account behind a connection', () => {
  beforeEach(() => {
    vi.stubEnv('TELEGRAM_LOGIN_CLIENT_ID', '9252640884');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('returns the Telegram user id and the username as handle', async () => {
    await expect(
      identify(
        buildIdToken({ ...TELEGRAM_CLAIMS, preferred_username: 'jane' }),
      ),
    ).resolves.toEqual({
      externalAccountId: '987654321',
      handle: '@jane',
      name: 'Jane Doe',
    });
  });

  it('falls back to the name for an account without a username', async () => {
    await expect(identify(buildIdToken(TELEGRAM_CLAIMS))).resolves.toEqual({
      externalAccountId: '987654321',
      handle: 'Jane Doe',
      name: 'Jane Doe',
    });
  });

  it('accepts the bot id as a number or inside an audience list', async () => {
    await expect(
      identify(buildIdToken({ ...TELEGRAM_CLAIMS, aud: 9252640884 })),
    ).resolves.toMatchObject({ externalAccountId: '987654321' });

    await expect(
      identify(buildIdToken({ ...TELEGRAM_CLAIMS, aud: ['9252640884'] })),
    ).resolves.toMatchObject({ externalAccountId: '987654321' });
  });

  it('refuses a login that was issued for another bot', async () => {
    await expect(
      identify(buildIdToken({ ...TELEGRAM_CLAIMS, aud: '111' })),
    ).rejects.toThrow('not issued for this bot');
  });

  it('refuses a login that Telegram did not issue', async () => {
    await expect(
      identify(
        buildIdToken({ ...TELEGRAM_CLAIMS, iss: 'https://example.com' }),
      ),
    ).rejects.toThrow('not issued for this bot');
  });

  it('refuses a login without a numeric account id', async () => {
    await expect(
      identify(buildIdToken({ ...TELEGRAM_CLAIMS, id: '987654321' })),
    ).rejects.toThrow('did not return the id');
  });

  it('refuses a login on a server that does not hand over the id_token', async () => {
    await expect(identify(undefined)).rejects.toThrow(
      'did not return an id_token',
    );
  });

  it('refuses a login with an id_token that holds no claims', async () => {
    await expect(identify('header.bnVsbA.signature')).rejects.toThrow(
      'malformed id_token',
    );
  });

  it('refuses a login when the client id is not set on the server', async () => {
    vi.stubEnv('TELEGRAM_LOGIN_CLIENT_ID', '');

    await expect(identify(buildIdToken(TELEGRAM_CLAIMS))).rejects.toThrow(
      'TELEGRAM_LOGIN_CLIENT_ID is not set',
    );
  });
});
