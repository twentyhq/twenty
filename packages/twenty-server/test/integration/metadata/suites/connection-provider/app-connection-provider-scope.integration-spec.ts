import { http, HttpResponse } from 'msw';
import request from 'supertest';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { findConnectionProvidersByApplication } from 'test/integration/metadata/suites/connection-provider/utils/find-connection-providers-by-application.util';
import { readFlowCookie } from 'test/integration/metadata/suites/connection-provider/utils/read-flow-cookie.util';
import { buildSignedInBrowserHeaders } from 'test/integration/metadata/suites/connection-provider/utils/build-signed-in-browser-headers.util';
import { generateTransientToken } from 'test/integration/utils/generate-transient-token.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { setupHttpMock } from 'test/integration/utils/http-mock.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { type ConnectionProviderManifest } from 'twenty-shared/application';
import { ConnectedAccountProvider } from 'twenty-shared/types';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';
import { z } from 'zod';

import { plaintextStringSchema } from 'src/engine/core-modules/secret-encryption/branded-strings/plaintext-string.type';
import { type SecretEncryptionService } from 'src/engine/core-modules/secret-encryption/secret-encryption.service';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';

const APPLICATION_IDENTIFIER = v4();
const ROLE_IDENTIFIER = v4();
const WORKSPACE_PROVIDER_IDENTIFIER = v4();
const USER_PROVIDER_IDENTIFIER = v4();
const SINGLE_WORKSPACE_PROVIDER_IDENTIFIER = v4();
const SINGLE_USER_PROVIDER_IDENTIFIER = v4();
const TOKEN_ENDPOINT = 'https://scoped-provider.example.com/token';

const buildProvider = ({
  universalIdentifier,
  name,
  scope,
  allowMultipleConnections,
}: {
  universalIdentifier: string;
  name: string;
  scope: 'USER' | 'WORKSPACE';
  allowMultipleConnections?: boolean;
}): ConnectionProviderManifest => ({
  universalIdentifier,
  name,
  displayName: name,
  type: 'oauth',
  scope,
  allowMultipleConnections,
  oauth: {
    authorizationEndpoint: 'https://scoped-provider.example.com/authorize',
    tokenEndpoint: TOKEN_ENDPOINT,
    scopes: ['read'],
    clientIdVariable: 'CLIENT_ID',
    clientSecretVariable: 'CLIENT_SECRET',
  },
});

const syncProviders = async () => {
  const { errors } = await syncApplication({
    manifest: buildBaseManifest({
      appId: APPLICATION_IDENTIFIER,
      roleId: ROLE_IDENTIFIER,
      overrides: {
        connectionProviders: [
          buildProvider({
            universalIdentifier: WORKSPACE_PROVIDER_IDENTIFIER,
            name: 'workspace-provider',
            scope: 'WORKSPACE',
          }),
          buildProvider({
            universalIdentifier: USER_PROVIDER_IDENTIFIER,
            name: 'user-provider',
            scope: 'USER',
          }),
          buildProvider({
            universalIdentifier: SINGLE_WORKSPACE_PROVIDER_IDENTIFIER,
            name: 'single-workspace-provider',
            scope: 'WORKSPACE',
            allowMultipleConnections: false,
          }),
          buildProvider({
            universalIdentifier: SINGLE_USER_PROVIDER_IDENTIFIER,
            name: 'single-user-provider',
            scope: 'USER',
            allowMultipleConnections: false,
          }),
        ],
      },
    }),
  });

  expect(errors).toBeUndefined();
  jest.useRealTimers();
};

describe('app connections follow the provider scope', () => {
  let applicationId: string;
  let providerByName: Record<string, { id: string; scope: string }>;
  let tokenExchanges: string[];

  setupHttpMock(
    http.post(TOKEN_ENDPOINT, async ({ request: tokenRequest }) => {
      const { code } = z
        .object({ code: z.string().min(1) })
        .parse(await tokenRequest.json());

      tokenExchanges.push(code);

      return HttpResponse.json({
        access_token: code,
        refresh_token: `refresh-${code}`,
        token_type: 'Bearer',
        scope: 'read',
      });
    }),
  );

  const readAccounts = (): Promise<ConnectedAccountEntity[]> =>
    globalThis.testDataSource.query(
      'SELECT * FROM core."connectedAccount" WHERE "applicationId" = $1 ORDER BY "createdAt", id',
      [applicationId],
    );

  const insertConnection = async ({
    providerName,
    userWorkspaceId = USER_WORKSPACE_DATA_SEED_IDS.JANE,
    archivedAt = null,
  }: {
    providerName: string;
    userWorkspaceId?: string;
    archivedAt?: Date | null;
  }): Promise<string> => {
    const id = v4();

    await globalThis.testDataSource.query(
      `INSERT INTO core."connectedAccount"
         (id, handle, provider, scope, "workspaceId", "userWorkspaceId",
          "applicationId", "connectionProviderId", "archivedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        id,
        `${providerName}@example.com`,
        ConnectedAccountProvider.APP,
        providerByName[providerName].scope,
        SEED_APPLE_WORKSPACE_ID,
        userWorkspaceId,
        applicationId,
        providerByName[providerName].id,
        archivedAt,
      ],
    );

    return id;
  };

  let browserCookie: string | undefined;

  const authorize = async ({
    providerName,
    reconnectingConnectedAccountId,
  }: {
    providerName: string;
    reconnectingConnectedAccountId?: string;
  }): Promise<{ state: string | null; errorMessage: string | null }> => {
    const transientToken = await generateTransientToken();
    const response = await request(`http://localhost:${APP_PORT}`)
      .get('/auth/apps/authorize')
      .set(await buildSignedInBrowserHeaders({ transientToken }))
      .query({
        applicationId,
        providerName,
        transientToken,
        ...(isDefined(reconnectingConnectedAccountId)
          ? { reconnectingConnectedAccountId }
          : {}),
      });

    expect(response.status).toBe(302);
    browserCookie = readFlowCookie(response);
    const location = new URL(response.headers.location);

    return {
      state: location.searchParams.get('state'),
      errorMessage: location.searchParams.get('errorMessage'),
    };
  };

  const authorizeOrThrow = async (
    args: Parameters<typeof authorize>[0],
  ): Promise<string> => {
    const { state, errorMessage } = await authorize(args);

    expect(errorMessage).toBeNull();
    assertIsDefinedOrThrow(state);

    return state;
  };

  const callback = async (state: string, code: string) => {
    const response = await request(`http://localhost:${APP_PORT}`)
      .get('/auth/apps/callback')
      .set('Cookie', browserCookie ?? '')
      .query({ state, code });

    expect(response.status).toBe(302);
    await waitForAllJobsToFinish();

    return new URL(response.headers.location).searchParams.get('errorMessage');
  };

  beforeAll(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: APPLICATION_IDENTIFIER,
      name: 'Connection provider scope',
      description: 'Connections follow the provider scope',
      sourcePath: 'connection-provider-scope',
    });
    jest.useRealTimers();

    await syncProviders();

    const providers = await findConnectionProvidersByApplication(
      APPLICATION_IDENTIFIER,
    );

    applicationId = providers[0].applicationId;
    providerByName = Object.fromEntries(
      providers.map((provider) => [provider.name, provider]),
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
          applicationId,
        ],
      );
    }
  }, 120000);

  beforeEach(() => {
    tokenExchanges = [];
  });

  afterEach(async () => {
    await globalThis.testDataSource.query(
      'DELETE FROM core."connectedAccount" WHERE "applicationId" = $1',
      [applicationId],
    );
  });

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APPLICATION_IDENTIFIER,
    });
  });

  it('creates a workspace connection on a WORKSPACE provider', async () => {
    const errorMessage = await callback(
      await authorizeOrThrow({ providerName: 'workspace-provider' }),
      'workspace-code',
    );

    expect(errorMessage).toBeNull();
    expect(await readAccounts()).toMatchObject([{ scope: 'WORKSPACE' }]);
  });

  it('creates a personal connection on a USER provider', async () => {
    const errorMessage = await callback(
      await authorizeOrThrow({ providerName: 'user-provider' }),
      'user-code',
    );

    expect(errorMessage).toBeNull();
    expect(await readAccounts()).toMatchObject([
      {
        scope: 'USER',
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
      },
    ]);
  });

  it('reconnects an existing connection with the provider scope', async () => {
    const connectedAccountId = await insertConnection({
      providerName: 'user-provider',
    });

    const errorMessage = await callback(
      await authorizeOrThrow({
        providerName: 'user-provider',
        reconnectingConnectedAccountId: connectedAccountId,
      }),
      'reconnect-code',
    );

    expect(errorMessage).toBeNull();
    expect(await readAccounts()).toMatchObject([
      { id: connectedAccountId, scope: 'USER' },
    ]);
    expect(tokenExchanges).toEqual(['reconnect-code']);
  });

  describe('when the provider allows a single connection', () => {
    it("refuses a member's second connection on a USER provider", async () => {
      await insertConnection({ providerName: 'single-user-provider' });

      const { state, errorMessage } = await authorize({
        providerName: 'single-user-provider',
      });

      expect(state).toBeNull();
      expect(errorMessage).toContain('allows a single connection');
      expect(await readAccounts()).toHaveLength(1);
    });

    it('ignores an archived connection', async () => {
      await insertConnection({
        providerName: 'single-workspace-provider',
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.TIM,
        archivedAt: new Date(),
      });

      const errorMessage = await callback(
        await authorizeOrThrow({ providerName: 'single-workspace-provider' }),
        'after-archived-code',
      );

      expect(errorMessage).toBeNull();
      expect(await readAccounts()).toHaveLength(2);
    });

    it("ignores another member's connection on a USER provider", async () => {
      await insertConnection({
        providerName: 'single-user-provider',
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.TIM,
      });

      const errorMessage = await callback(
        await authorizeOrThrow({ providerName: 'single-user-provider' }),
        'second-member-code',
      );

      expect(errorMessage).toBeNull();
      expect(await readAccounts()).toHaveLength(2);
    });

    it('refuses a second connection on a WORKSPACE provider, whoever made the first', async () => {
      await insertConnection({
        providerName: 'single-workspace-provider',
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.TIM,
      });

      const { errorMessage } = await authorize({
        providerName: 'single-workspace-provider',
      });

      expect(errorMessage).toContain('allows a single connection');
      expect(await readAccounts()).toHaveLength(1);
    });

    it('still reconnects the existing connection', async () => {
      const connectedAccountId = await insertConnection({
        providerName: 'single-user-provider',
      });

      const errorMessage = await callback(
        await authorizeOrThrow({
          providerName: 'single-user-provider',
          reconnectingConnectedAccountId: connectedAccountId,
        }),
        'single-reconnect-code',
      );

      expect(errorMessage).toBeNull();
      expect(await readAccounts()).toMatchObject([{ id: connectedAccountId }]);
    });
  });
});
