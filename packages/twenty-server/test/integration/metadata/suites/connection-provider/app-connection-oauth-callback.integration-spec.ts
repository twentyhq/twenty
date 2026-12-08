import { createHash } from 'crypto';

import { http, HttpResponse } from 'msw';
import request from 'supertest';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { uploadApplicationFile } from 'test/integration/metadata/suites/application/utils/upload-application-file.util';
import { readFlowCookie } from 'test/integration/metadata/suites/connection-provider/utils/read-flow-cookie.util';
import { buildSignedInBrowserHeaders } from 'test/integration/metadata/suites/connection-provider/utils/build-signed-in-browser-headers.util';
import { generateTransientTokenResponse } from 'test/integration/utils/generate-transient-token.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { setupHttpMock } from 'test/integration/utils/http-mock.util';
import { type MarkerServer } from 'test/integration/types/marker-server.type';
import { startMarkerServer } from 'test/integration/utils/start-marker-server.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import {
  type LogicFunctionManifest,
  type Manifest,
} from 'twenty-shared/application';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';
import { v4 } from 'uuid';
import { z } from 'zod';

import { type ConnectionProviderEntity } from 'src/engine/core-modules/application/connection-provider/connection-provider.entity';
import { plaintextStringSchema } from 'src/engine/core-modules/secret-encryption/branded-strings/plaintext-string.type';
import { type SecretEncryptionService } from 'src/engine/core-modules/secret-encryption/secret-encryption.service';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { type ConnectedAccountTokenEncryptionService } from 'src/engine/metadata-modules/connected-account/services/connected-account-token-encryption.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const APPLICATION_IDENTIFIER = v4();
const PROVIDER_IDENTIFIER = v4();
const IDENTIFY_ACCOUNT_IDENTIFIER = v4();
const ON_CONNECT_IDENTIFIER = v4();
const TOKEN_ENDPOINT = 'https://connection-provider.example.com/token';
// Telegram's OpenID Connect login rejects a longer state
const PROVIDER_STATE_MAX_LENGTH = 256;

// The token endpoint echoes the authorization code as the access token, and
// the identify function reads the account from its "<account>:<suffix>" shape.
const IDENTIFY_ACCOUNT_SOURCE = `export const handler = ({ accessToken, idToken }) => {
  const [account] = accessToken.split(':');
  if (account === 'openid') return { externalAccountId: idToken };
  if (account === 'unidentifiable') return { externalAccountId: null };
  if (account === 'silent') return;
  if (account === 'broken') throw new Error('upstream identity endpoint failed');
  return { externalAccountId: account, handle: 'Handle ' + account };
};`;

describe('app connection OAuth callback', () => {
  let provider: ConnectionProviderEntity;
  let markerServer: MarkerServer;
  let onConnectExecutionsUrl: string;
  let tokenExchanges: string[];

  setupHttpMock(
    http.post(TOKEN_ENDPOINT, async ({ request: tokenRequest }) => {
      const { code } = z
        .object({ code: z.string().min(1) })
        .parse(await tokenRequest.json());

      tokenExchanges.push(code);

      if (code.startsWith('rejected:')) {
        return HttpResponse.json(
          { error: 'invalid_client', error_description: 'Bad client secret' },
          { status: 401 },
        );
      }

      return HttpResponse.json({
        access_token: code,
        refresh_token: `refresh-${code}`,
        ...(code.startsWith('openid:') ? { id_token: `id-token-${code}` } : {}),
        token_type: 'Bearer',
        scope: 'read',
      });
    }),
  );

  const readExecutions = (markerUrl: string): string[] =>
    markerServer.hasMarker(markerUrl)
      ? markerServer.readMarker(markerUrl).trim().split('\n')
      : [];

  const readAccounts = (): Promise<ConnectedAccountEntity[]> =>
    globalThis.testDataSource.query(
      'SELECT * FROM core."connectedAccount" WHERE "connectionProviderId" = $1 ORDER BY "createdAt", id',
      [provider.id],
    );

  const decryptAccessToken = (connectedAccount: ConnectedAccountEntity) => {
    const encryption =
      getAppProviderByClassName<ConnectedAccountTokenEncryptionService>(
        'ConnectedAccountTokenEncryptionService',
      );

    assertIsDefinedOrThrow(connectedAccount.accessToken);

    return encryption.decrypt({
      ciphertext: connectedAccount.accessToken,
      workspaceId: SEED_APPLE_WORKSPACE_ID,
    });
  };

  let browserCookie: string | undefined;

  type AuthorizeArgs = {
    reconnectingConnectedAccountId?: string;
    redirectLocation?: string;
    errorRedirectLocation?: string;
    providerName?: string;
    browserHeaders?: Record<string, string>;
  };

  const requestAuthorization = async ({
    reconnectingConnectedAccountId,
    redirectLocation,
    errorRedirectLocation,
    providerName = provider.name,
    browserHeaders,
  }: AuthorizeArgs = {}): Promise<URL> => {
    const transient = await generateTransientTokenResponse({
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    expect(transient.errors).toBeUndefined();

    const transientToken =
      transient.data.generateTransientToken.transientToken.token;
    const response = await request(`http://localhost:${APP_PORT}`)
      .get('/auth/apps/authorize')
      .set(
        browserHeaders ??
          (await buildSignedInBrowserHeaders({ transientToken })),
      )
      .query({
        applicationId: provider.applicationId,
        providerName,
        transientToken,
        reconnectingConnectedAccountId,
        redirectLocation,
        errorRedirectLocation,
      });

    expect(response.status).toBe(302);
    browserCookie = readFlowCookie(response);

    return new URL(response.headers.location);
  };

  const authorize = async (args: AuthorizeArgs = {}): Promise<string> => {
    const authorizationUrl = await requestAuthorization(args);

    expect(authorizationUrl.origin).toBe(
      'https://connection-provider.example.com',
    );
    const state = authorizationUrl.searchParams.get('state');

    assertIsDefinedOrThrow(state);
    expect(state.length).toBeLessThanOrEqual(PROVIDER_STATE_MAX_LENGTH);

    return state;
  };

  const callback = async (state: string, code: string): Promise<URL> => {
    const response = await request(`http://localhost:${APP_PORT}`)
      .get('/auth/apps/callback')
      .set('Cookie', browserCookie ?? '')
      .query({ state, code });

    expect(response.status).toBe(302);
    await waitForAllJobsToFinish();

    return new URL(response.headers.location);
  };

  beforeAll(async () => {
    markerServer = await startMarkerServer();
    onConnectExecutionsUrl = markerServer.markerUrl('on-connect-executions');

    await setupApplicationForSync({
      applicationUniversalIdentifier: APPLICATION_IDENTIFIER,
      name: 'OAuth callback integration',
      description: 'Callback account identification and onConnect execution',
      sourcePath: 'oauth-callback-integration',
    });
    jest.useRealTimers();

    const functions = [
      {
        universalIdentifier: IDENTIFY_ACCOUNT_IDENTIFIER,
        name: 'identify-account',
        source: IDENTIFY_ACCOUNT_SOURCE,
      },
      {
        universalIdentifier: ON_CONNECT_IDENTIFIER,
        name: 'on-connect',
        source: `export const handler = async ({ connectedAccountId }) => {
  await fetch(${JSON.stringify(onConnectExecutionsUrl)}, { method: 'POST', body: connectedAccountId + '\\n' });
};`,
      },
    ];

    for (const logicFunction of functions) {
      const uploaded = await uploadApplicationFile({
        applicationUniversalIdentifier: APPLICATION_IDENTIFIER,
        fileFolder: 'BuiltLogicFunction',
        filePath: `dist/${logicFunction.name}.mjs`,
        filename: `${logicFunction.name}.mjs`,
        contentType: 'application/javascript',
        fileBuffer: Buffer.from(logicFunction.source),
      });

      expect(uploaded.errors).toBeUndefined();
    }

    const { errors } = await syncApplication({
      manifest: buildBaseManifest({
        appId: APPLICATION_IDENTIFIER,
        roleId: v4(),
        overrides: {
          logicFunctions: functions.map((logicFunction) => ({
            universalIdentifier: logicFunction.universalIdentifier,
            name: logicFunction.name,
            handlerName: 'handler',
            sourceHandlerPath: `src/${logicFunction.name}.ts`,
            builtHandlerPath: `dist/${logicFunction.name}.mjs`,
            builtHandlerChecksum: createHash('sha256')
              .update(logicFunction.source)
              .digest('hex'),
            timeoutSeconds: 10,
          })),
          connectionProviders: [
            {
              universalIdentifier: PROVIDER_IDENTIFIER,
              name: 'callback-provider',
              displayName: 'Callback provider',
              type: 'oauth',
              oauth: {
                authorizationEndpoint:
                  'https://connection-provider.example.com/authorize',
                tokenEndpoint: TOKEN_ENDPOINT,
                scopes: ['read'],
                clientIdVariable: 'CLIENT_ID',
                clientSecretVariable: 'CLIENT_SECRET',
              },
              identifyAccountLogicFunction: {
                universalIdentifier: IDENTIFY_ACCOUNT_IDENTIFIER,
              },
              onConnectLogicFunction: {
                universalIdentifier: ON_CONNECT_IDENTIFIER,
              },
            },
          ],
        },
      }),
    });

    expect(errors).toBeUndefined();
    jest.useRealTimers();
    [provider] = await globalThis.testDataSource.query(
      'SELECT * FROM core."connectionProvider" WHERE "universalIdentifier" = $1',
      [PROVIDER_IDENTIFIER],
    );
    const encryption = getAppProviderByClassName<SecretEncryptionService>(
      'SecretEncryptionService',
    );

    for (const key of ['CLIENT_ID', 'CLIENT_SECRET']) {
      await globalThis.testDataSource.query(
        `INSERT INTO core."applicationRegistrationVariable" (key, "encryptedValue", "applicationRegistrationId")
         SELECT $1, $2, "applicationRegistrationId" FROM core.application WHERE id = $3`,
        [
          key,
          encryption.encryptVersioned(
            plaintextStringSchema.parse(`test-${key}`),
          ),
          provider.applicationId,
        ],
      );
    }
  }, 120000);

  beforeEach(() => {
    tokenExchanges = [];
    markerServer.clearMarker(onConnectExecutionsUrl);
  });

  afterEach(async () => {
    await globalThis.testDataSource.query(
      'DELETE FROM core."connectedAccount" WHERE "applicationId" = $1',
      [provider.applicationId],
    );
  });

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APPLICATION_IDENTIFIER,
    });
    await markerServer.close();
  });

  it('refuses a callback from a browser that did not start the sign-in', async () => {
    const state = await authorize();

    browserCookie = undefined;

    const redirect = await callback(state, 'team-a:first');

    expect(redirect.searchParams.get('errorMessage')).toContain(
      'browser that started it',
    );
    expect(await readAccounts()).toEqual([]);
    expect(readExecutions(onConnectExecutionsUrl)).toEqual([]);
  });

  it('refuses to start a sign-in in a browser that is not signed in to Twenty', async () => {
    const redirect = await requestAuthorization({ browserHeaders: {} });

    expect(redirect.searchParams.get('errorMessage')).toContain(
      'signed in as the requesting user',
    );
    expect(browserCookie).toBeUndefined();
  });

  it('refuses to start a sign-in in a browser signed in as another member', async () => {
    const otherMember = await generateTransientTokenResponse({
      token: APPLE_PHIL_GUEST_ACCESS_TOKEN,
    });

    const redirect = await requestAuthorization({
      browserHeaders: await buildSignedInBrowserHeaders({
        transientToken:
          otherMember.data.generateTransientToken.transientToken.token,
      }),
    });

    expect(redirect.searchParams.get('errorMessage')).toContain(
      'signed in as the requesting user',
    );
    expect(browserCookie).toBeUndefined();
  });

  it('stores the identified account on first connect and runs onConnect for it', async () => {
    const redirect = await callback(await authorize(), 'team-a:first');
    const [connection] = await readAccounts();

    expect(redirect.searchParams.get('errorMessage')).toBeNull();
    expect(connection).toMatchObject({
      externalAccountId: 'team-a',
      handle: 'Handle team-a',
    });
    expect(readExecutions(onConnectExecutionsUrl)).toEqual([connection.id]);
  });

  it('hands the id_token of an OpenID Connect provider to the identify function', async () => {
    const redirect = await callback(await authorize(), 'openid:first');

    expect(redirect.searchParams.has('errorMessage')).toBe(false);
    expect(await readAccounts()).toMatchObject([
      { externalAccountId: 'id-token-openid:first' },
    ]);
  });

  it('replaces credentials on the same connection when the reconnect resolves to the same account', async () => {
    await callback(await authorize(), 'team-a:first');
    const [original] = await readAccounts();

    const redirect = await callback(
      await authorize({ reconnectingConnectedAccountId: original.id }),
      'team-a:second',
    );
    const connections = await readAccounts();

    expect(redirect.searchParams.has('errorMessage')).toBe(false);
    expect(connections).toHaveLength(1);
    expect(connections[0]).toMatchObject({
      id: original.id,
      externalAccountId: 'team-a',
    });
    expect(decryptAccessToken(connections[0])).toBe('team-a:second');
    expect(readExecutions(onConnectExecutionsUrl)).toEqual([
      original.id,
      original.id,
    ]);
  });

  it('restores an archived connection when the reconnect resolves to the same account', async () => {
    await callback(await authorize(), 'team-a:first');
    const [original] = await readAccounts();

    await globalThis.testDataSource.query(
      'UPDATE core."connectedAccount" SET "archivedAt" = NOW(), "authFailedAt" = NOW(), "accessToken" = NULL, "refreshToken" = NULL WHERE id = $1',
      [original.id],
    );

    const redirect = await callback(
      await authorize({ reconnectingConnectedAccountId: original.id }),
      'team-a:second',
    );
    const [reconnected] = await readAccounts();

    expect(redirect.searchParams.has('errorMessage')).toBe(false);
    expect(reconnected).toMatchObject({
      id: original.id,
      archivedAt: null,
      authFailedAt: null,
    });
    expect(decryptAccessToken(reconnected)).toBe('team-a:second');
  });

  it('refuses a reconnect that resolves to a different account and leaves the connection untouched', async () => {
    await callback(await authorize(), 'team-a:first');
    const [original] = await readAccounts();

    const redirect = await callback(
      await authorize({ reconnectingConnectedAccountId: original.id }),
      'team-b:first',
    );
    const connections = await readAccounts();

    expect(redirect.searchParams.get('errorMessage')).toContain(
      'Handle team-b',
    );
    expect(redirect.searchParams.get('errorMessage')).toContain(
      'Handle team-a',
    );
    expect(connections).toHaveLength(1);
    expect(connections[0]).toMatchObject({
      id: original.id,
      externalAccountId: 'team-a',
      handle: 'Handle team-a',
    });
    expect(decryptAccessToken(connections[0])).toBe('team-a:first');
    expect(readExecutions(onConnectExecutionsUrl)).toEqual([original.id]);
  });

  it('pins the identified account on a reconnect target that predates identification', async () => {
    await callback(await authorize(), 'team-a:first');
    const [original] = await readAccounts();

    await globalThis.testDataSource.query(
      'UPDATE core."connectedAccount" SET "externalAccountId" = NULL WHERE id = $1',
      [original.id],
    );

    const redirect = await callback(
      await authorize({ reconnectingConnectedAccountId: original.id }),
      'team-b:first',
    );
    const [reconnected] = await readAccounts();

    expect(redirect.searchParams.has('errorMessage')).toBe(false);
    expect(reconnected).toMatchObject({
      id: original.id,
      externalAccountId: 'team-b',
    });
  });

  it('keeps the previous behaviour when the identify function opts out', async () => {
    const redirect = await callback(await authorize(), 'unidentifiable:first');
    const [connection] = await readAccounts();

    expect(redirect.searchParams.has('errorMessage')).toBe(false);
    expect(connection.externalAccountId).toBeNull();
    expect(readExecutions(onConnectExecutionsUrl)).toEqual([connection.id]);
  });

  it('clears the stored account when a reconnect opts out', async () => {
    await callback(await authorize(), 'team-a:first');
    const [original] = await readAccounts();

    const redirect = await callback(
      await authorize({ reconnectingConnectedAccountId: original.id }),
      'unidentifiable:second',
    );
    const connections = await readAccounts();

    expect(redirect.searchParams.has('errorMessage')).toBe(false);
    expect(connections).toHaveLength(1);
    expect(connections[0]).toMatchObject({
      id: original.id,
      externalAccountId: null,
    });
    expect(decryptAccessToken(connections[0])).toBe('unidentifiable:second');
  });

  it('saves nothing and skips onConnect when the identify function returns nothing', async () => {
    const redirect = await callback(await authorize(), 'silent:first');

    expect(redirect.searchParams.get('errorMessage')).toContain(
      'invalid result',
    );
    expect(await readAccounts()).toEqual([]);
    expect(readExecutions(onConnectExecutionsUrl)).toEqual([]);
  });

  it('saves nothing and skips onConnect when the identify function fails', async () => {
    const redirect = await callback(await authorize(), 'broken:first');

    expect(redirect.searchParams.get('errorMessage')).toContain(
      'upstream identity endpoint failed',
    );
    expect(redirect.searchParams.get('errorMessage')).not.toContain(
      'broken:first',
    );
    expect(await readAccounts()).toEqual([]);
    expect(readExecutions(onConnectExecutionsUrl)).toEqual([]);
  });

  it('returns to where the flow started with a short message when the token exchange fails', async () => {
    const redirectLocation = `/settings/app-preferences/${provider.applicationId}#connections`;

    const redirect = await callback(
      await authorize({ redirectLocation }),
      'rejected:first',
    );

    expect(redirect.pathname).toBe(
      `/settings/app-preferences/${provider.applicationId}`,
    );
    expect(redirect.hash).toBe('#connections');
    expect(redirect.searchParams.get('errorMessage')).toBe(
      'Failed to exchange the authorization code for an access token.',
    );
    expect(tokenExchanges).toEqual(['rejected:first']);
    expect(await readAccounts()).toEqual([]);
  });

  it('returns to the error redirect location rather than the post-connect page when the identify function fails', async () => {
    const redirect = await callback(
      await authorize({
        redirectLocation: `/settings/app-preferences/${provider.applicationId}#connections`,
        errorRedirectLocation: '/settings/app-preferences',
      }),
      'broken:first',
    );

    expect(redirect.pathname).toBe('/settings/app-preferences');
    expect(redirect.hash).toBe('');
    expect(redirect.searchParams.get('errorMessage')).toContain(
      'upstream identity endpoint failed',
    );
  });

  describe('error redirect target on authorize', () => {
    const UNKNOWN_PROVIDER_NAME = 'unknown-provider';

    it.each(['https://evil.com/x', '//evil.com/x', '/\\evil.com'])(
      'stays on the workspace URL when redirectLocation is %s',
      async (redirectLocation) => {
        const fallbackRedirect = await requestAuthorization({
          providerName: UNKNOWN_PROVIDER_NAME,
        });
        const redirect = await requestAuthorization({
          providerName: UNKNOWN_PROVIDER_NAME,
          redirectLocation,
        });

        expect(redirect.origin).toBe(fallbackRedirect.origin);
        expect(redirect.hostname).not.toContain('evil.com');
        expect(redirect.searchParams.get('errorMessage')).not.toBeNull();
      },
    );

    it.each(['http://', '//'])(
      'falls back to the app preferences page when redirectLocation is the malformed %s',
      async (redirectLocation) => {
        const fallbackRedirect = await requestAuthorization({
          providerName: UNKNOWN_PROVIDER_NAME,
        });
        const redirect = await requestAuthorization({
          providerName: UNKNOWN_PROVIDER_NAME,
          redirectLocation,
        });

        expect(redirect.origin).toBe(fallbackRedirect.origin);
        expect(redirect.pathname).toBe('/settings/app-preferences');
        expect(redirect.searchParams.get('errorMessage')).not.toBeNull();
      },
    );

    it('prefers the error redirect location over the post-connect page', async () => {
      const redirect = await requestAuthorization({
        providerName: UNKNOWN_PROVIDER_NAME,
        redirectLocation: `/settings/app-preferences/${provider.applicationId}`,
        errorRedirectLocation: '/settings/accounts',
      });

      expect(redirect.pathname).toBe('/settings/accounts');
      expect(redirect.searchParams.get('errorMessage')).not.toBeNull();
    });

    it('lands on the custom domain when the workspace has one enabled', async () => {
      const customDomain = `oauth-${v4().slice(0, 8)}.example.com`;
      const [original] = await globalThis.testDataSource.query(
        'SELECT "customDomain", "isCustomDomainEnabled" FROM core.workspace WHERE id = $1',
        [SEED_APPLE_WORKSPACE_ID],
      );

      await globalThis.testDataSource.query(
        'UPDATE core.workspace SET "customDomain" = $1, "isCustomDomainEnabled" = true WHERE id = $2',
        [customDomain, SEED_APPLE_WORKSPACE_ID],
      );

      try {
        const redirect = await requestAuthorization({
          providerName: UNKNOWN_PROVIDER_NAME,
        });

        expect(redirect.hostname).toBe(customDomain);
        expect(redirect.searchParams.get('errorMessage')).not.toBeNull();
      } finally {
        await globalThis.testDataSource.query(
          'UPDATE core.workspace SET "customDomain" = $1, "isCustomDomainEnabled" = $2 WHERE id = $3',
          [
            original.customDomain,
            original.isCustomDomainEnabled,
            SEED_APPLE_WORKSPACE_ID,
          ],
        );
      }
    });
  });

  it('rejects tampered state before exchanging a code or executing the app', async () => {
    const state = await authorize();
    const redirect = await callback(`${state}invalid`, 'team-a:first');

    expect(redirect.searchParams.get('errorMessage')).toContain(
      'invalid or expired',
    );
    expect(redirect.pathname).toBe('/settings/app-preferences');
    expect(tokenExchanges).toEqual([]);
    expect(readExecutions(onConnectExecutionsUrl)).toEqual([]);
    expect(await readAccounts()).toEqual([]);
  });

  describe('identify function owned by another application', () => {
    const OTHER_APPLICATION_IDENTIFIER = v4();
    const OTHER_IDENTIFY_ACCOUNT_IDENTIFIER = v4();
    const OTHER_ROLE_IDENTIFIER = v4();
    let otherIdentifyExecutionsUrl: string;
    let otherLogicFunctionManifest: LogicFunctionManifest;

    const buildOtherApplicationManifest = (
      connectionProviders: Manifest['connectionProviders'] = [],
    ) =>
      buildBaseManifest({
        appId: OTHER_APPLICATION_IDENTIFIER,
        roleId: OTHER_ROLE_IDENTIFIER,
        overrides: {
          roles: [
            {
              universalIdentifier: OTHER_ROLE_IDENTIFIER,
              label: 'Other application role',
            },
          ],
          logicFunctions: [otherLogicFunctionManifest],
          connectionProviders,
        },
      });

    beforeAll(async () => {
      otherIdentifyExecutionsUrl = markerServer.markerUrl(
        'other-identify-executions',
      );

      const source = `export const handler = async () => {
  await fetch(${JSON.stringify(otherIdentifyExecutionsUrl)}, { method: 'POST', body: 'executed\\n' });
  return { externalAccountId: 'other-application' };
};`;

      await setupApplicationForSync({
        applicationUniversalIdentifier: OTHER_APPLICATION_IDENTIFIER,
        name: 'OAuth callback other application',
        description: 'Owns a logic function another app tries to use',
        sourcePath: 'oauth-callback-other-application',
      });
      jest.useRealTimers();

      const uploaded = await uploadApplicationFile({
        applicationUniversalIdentifier: OTHER_APPLICATION_IDENTIFIER,
        fileFolder: 'BuiltLogicFunction',
        filePath: 'dist/other-identify-account.mjs',
        filename: 'other-identify-account.mjs',
        contentType: 'application/javascript',
        fileBuffer: Buffer.from(source),
      });

      expect(uploaded.errors).toBeUndefined();

      otherLogicFunctionManifest = {
        universalIdentifier: OTHER_IDENTIFY_ACCOUNT_IDENTIFIER,
        name: 'other-identify-account',
        handlerName: 'handler',
        sourceHandlerPath: 'src/other-identify-account.ts',
        builtHandlerPath: 'dist/other-identify-account.mjs',
        builtHandlerChecksum: createHash('sha256').update(source).digest('hex'),
        timeoutSeconds: 10,
      };

      const { errors } = await syncApplication({
        manifest: buildOtherApplicationManifest(),
      });

      expect(errors).toBeUndefined();
      jest.useRealTimers();
    }, 120000);

    beforeEach(() => {
      markerServer.clearMarker(otherIdentifyExecutionsUrl);
    });

    afterAll(async () => {
      await cleanupApplicationAndAppRegistration({
        applicationUniversalIdentifier: OTHER_APPLICATION_IDENTIFIER,
      });
    });

    it('refuses to install a provider that references it without writing anything', async () => {
      const foreignProviderIdentifier = v4();
      const manifest = buildOtherApplicationManifest([
        {
          universalIdentifier: foreignProviderIdentifier,
          name: 'foreign-identify-provider',
          displayName: 'Foreign identify provider',
          type: 'oauth',
          oauth: {
            authorizationEndpoint:
              'https://connection-provider.example.com/authorize',
            tokenEndpoint: TOKEN_ENDPOINT,
            scopes: ['read'],
            clientIdVariable: 'CLIENT_ID',
            clientSecretVariable: 'CLIENT_SECRET',
          },
          identifyAccountLogicFunction: {
            universalIdentifier: IDENTIFY_ACCOUNT_IDENTIFIER,
          },
        },
      ]);

      for (const dryRun of [true, false]) {
        const { errors } = await syncApplication({
          manifest,
          dryRun,
          expectToFail: true,
        });

        expect(errors?.[0]?.message).toContain(
          'identifyAccount logic function of connection provider foreign-identify-provider',
        );
      }

      expect(
        await globalThis.testDataSource.query(
          'SELECT id FROM core."connectionProvider" WHERE "universalIdentifier" = $1',
          [foreignProviderIdentifier],
        ),
      ).toEqual([]);
    });

    it('does not run it for a provider that already references it', async () => {
      await globalThis.testDataSource.query(
        'UPDATE core."connectionProvider" SET "identifyAccountLogicFunctionUniversalIdentifier" = $1 WHERE id = $2',
        [OTHER_IDENTIFY_ACCOUNT_IDENTIFIER, provider.id],
      );

      try {
        const redirect = await callback(await authorize(), 'team-a:first');

        expect(redirect.searchParams.get('errorMessage')).toContain(
          'not found in its application',
        );
        expect(await readAccounts()).toEqual([]);
        expect(readExecutions(otherIdentifyExecutionsUrl)).toEqual([]);
        expect(readExecutions(onConnectExecutionsUrl)).toEqual([]);
      } finally {
        await globalThis.testDataSource.query(
          'UPDATE core."connectionProvider" SET "identifyAccountLogicFunctionUniversalIdentifier" = $1 WHERE id = $2',
          [IDENTIFY_ACCOUNT_IDENTIFIER, provider.id],
        );
      }
    });
  });
});
