import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createKvFake } from 'src/__tests__/utils/create-kv-fake';
import { GOOGLE_CHAT_CONNECT_CODE_LIFETIME_MS } from 'src/logic-functions/constants/google-chat-connect-code-lifetime-ms';
import { googleChatConnectionStatusHandler } from 'src/logic-functions/google-chat-connection-status';
import { googleChatCreateConnectCodeHandler } from 'src/logic-functions/google-chat-create-connect-code';
import { googleChatDisconnectDomainHandler } from 'src/logic-functions/google-chat-disconnect-domain';
import { googleChatUninstallHandler } from 'src/logic-functions/google-chat-uninstall';
import { buildGoogleChatConnectCodeKvKey } from 'src/logic-functions/utils/build-google-chat-connect-code-kv-key';
import { buildGoogleChatDomainKvKey } from 'src/logic-functions/utils/build-google-chat-domain-kv-key';
import { connectGoogleChatDomain } from 'src/logic-functions/utils/connect-google-chat-domain';

const { kvHolder, hasRolesPermissionMock } = vi.hoisted(() => {
  const kvHolder: { kv?: ReturnType<typeof createKvFake>['kv'] } = {};

  return { kvHolder, hasRolesPermissionMock: vi.fn() };
});

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  get kv() {
    return kvHolder.kv;
  },
}));

vi.mock('twenty-sdk/utils', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  getServerRouteUrl: () => ENDPOINT_URL,
}));

vi.mock('src/logic-functions/utils/current-user-has-roles-permission', () => ({
  currentUserHasRolesPermission: hasRolesPermissionMock,
}));

const ENDPOINT_URL = 'https://twenty.example/s/google-chat/events';
const NOW = new Date('2026-12-15T10:00:00.000Z');
const DOMAIN_ID = '10bst6t';
const SENDER = { domainId: DOMAIN_ID, email: 'ada@acme.example' };

describe('connecting a Google Workspace organization from the settings', () => {
  let kvFake: ReturnType<typeof createKvFake>;

  const createConnectCodeOrThrow = async () => {
    const result = await googleChatCreateConnectCodeHandler();

    if (!result.success) {
      throw new Error(result.error);
    }

    return result.code;
  };

  const connectDomain = async () =>
    connectGoogleChatDomain({
      sender: SENDER,
      connectCode: await createConnectCodeOrThrow(),
    });

  const disconnect = (domainId?: string) =>
    googleChatDisconnectDomainHandler({ body: { domainId } });

  beforeEach(() => {
    vi.useFakeTimers({ now: NOW, toFake: ['Date'] });
    vi.stubEnv('GOOGLE_CHAT_PROJECT_NUMBER', '1034227096221');
    vi.stubEnv('GOOGLE_CHAT_SERVICE_ACCOUNT_KEY', '');

    kvFake = createKvFake();
    kvHolder.kv = kvFake.kv;
    hasRolesPermissionMock.mockResolvedValue(true);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.resetAllMocks();
  });

  describe('creating a connect code', () => {
    it('creates a code valid for 15 minutes and claims it for this workspace', async () => {
      const result = await googleChatCreateConnectCodeHandler();

      expect(result).toEqual({
        success: true,
        code: expect.any(String),
        expiresAtMs: NOW.getTime() + GOOGLE_CHAT_CONNECT_CODE_LIFETIME_MS,
      });
      expect(kvFake.serverClaims.size).toBe(1);
    });

    it('replaces the earlier code', async () => {
      const firstCode = await createConnectCodeOrThrow();
      const secondCode = await createConnectCodeOrThrow();

      expect(secondCode).not.toBe(firstCode);
      expect([...kvFake.serverClaims.keys()]).toEqual([
        buildGoogleChatConnectCodeKvKey(secondCode),
      ]);
      await expect(
        connectGoogleChatDomain({ sender: SENDER, connectCode: firstCode }),
      ).resolves.toBe('INVALID_CODE');
    });

    it('refuses a member without the roles permission', async () => {
      hasRolesPermissionMock.mockResolvedValue(false);

      await expect(googleChatCreateConnectCodeHandler()).resolves.toMatchObject(
        { success: false },
      );
      expect(kvFake.serverClaims.size).toBe(0);
    });
  });

  describe('reading the connection status', () => {
    it('lists the connected organizations with the endpoint to enter in Google Chat', async () => {
      await connectDomain();

      await expect(googleChatConnectionStatusHandler()).resolves.toEqual({
        isConfigured: false,
        endpointUrl: ENDPOINT_URL,
        connectedDomains: [
          {
            domainId: DOMAIN_ID,
            connectedByEmail: SENDER.email,
            connectedAt: NOW.toISOString(),
          },
        ],
      });
    });

    it('does not list the organizations of another workspace', async () => {
      await connectDomain();
      kvFake.actAsWorkspace('workspace-2');

      await expect(googleChatConnectionStatusHandler()).resolves.toMatchObject({
        connectedDomains: [],
      });
    });
  });

  describe('disconnecting an organization', () => {
    beforeEach(async () => {
      await connectDomain();
    });

    it('releases the organization so another workspace can connect it', async () => {
      await expect(disconnect(DOMAIN_ID)).resolves.toEqual({
        success: true,
        message: 'Disconnected the organization.',
      });
      expect(kvFake.serverClaims.size).toBe(0);

      kvFake.actAsWorkspace('workspace-2');

      await expect(connectDomain()).resolves.toBe('CONNECTED');
    });

    it('refuses a member without the roles permission', async () => {
      hasRolesPermissionMock.mockResolvedValue(false);

      await expect(disconnect(DOMAIN_ID)).resolves.toMatchObject({
        success: false,
        message: 'Not allowed',
      });
      expect([...kvFake.serverClaims.keys()]).toEqual([
        buildGoogleChatDomainKvKey(DOMAIN_ID),
      ]);
    });

    it('asks for the organization to disconnect', async () => {
      await expect(disconnect()).resolves.toMatchObject({
        success: false,
        message: 'Missing required fields',
      });
    });

    it('cannot release an organization another workspace connected', async () => {
      kvFake.actAsWorkspace('workspace-2');

      await expect(disconnect(DOMAIN_ID)).resolves.toMatchObject({
        success: true,
      });
      expect([...kvFake.serverClaims.keys()]).toEqual([
        buildGoogleChatDomainKvKey(DOMAIN_ID),
      ]);
    });
  });

  describe('uninstalling the app', () => {
    it('releases every connected organization and the pending connect code', async () => {
      await connectDomain();
      await createConnectCodeOrThrow();

      await expect(googleChatUninstallHandler()).resolves.toEqual({
        releasedDomainCount: 1,
      });
      expect(kvFake.serverClaims.size).toBe(0);
    });

    it('has nothing to release when nothing was connected', async () => {
      await expect(googleChatUninstallHandler()).resolves.toEqual({
        releasedDomainCount: 0,
      });
    });
  });
});
