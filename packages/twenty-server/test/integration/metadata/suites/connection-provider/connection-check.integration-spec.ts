import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { findConnectionProvidersByApplication } from 'test/integration/metadata/suites/connection-provider/utils/find-connection-providers-by-application.util';
import { connectionChecksQueryFactory } from 'test/integration/metadata/suites/connection-provider/utils/connection-checks-query-factory.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { makeMetadataApiRequestWithMemberRole } from 'test/integration/metadata/suites/utils/make-metadata-api-request-with-member-role.util';
import { ConnectedAccountProvider } from 'twenty-shared/types';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';
import { v4 as uuidv4 } from 'uuid';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';

const APP_ID = uuidv4();
const APP_ROLE_ID = uuidv4();
const APP_PROVIDER_ID = uuidv4();

const SHARED_CONNECTION_ID = uuidv4();
const PRIVATE_CONNECTION_OF_TIM_ID = uuidv4();

describe('connectionChecks (e2e)', () => {
  let applicationDbId: string;
  let connectionProviderDbId: string;

  const insertConnection = async ({
    id,
    scope,
    userWorkspaceId,
    connectionProviderId,
  }: {
    id: string;
    scope: 'USER' | 'WORKSPACE';
    userWorkspaceId: string;
    connectionProviderId: string;
  }): Promise<void> => {
    await globalThis.testDataSource.query(
      `INSERT INTO core."connectedAccount"
         (id, handle, provider, scope, "workspaceId", "userWorkspaceId",
          "applicationId", "connectionProviderId")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        id,
        'connection-check@apple.dev',
        ConnectedAccountProvider.APP,
        scope,
        SEED_APPLE_WORKSPACE_ID,
        userWorkspaceId,
        applicationDbId,
        connectionProviderId,
      ],
    );
  };

  beforeAll(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: APP_ID,
      name: 'test-connection-check',
      description: 'App for testing connection checks',
      sourcePath: 'test-connection-check',
    });

    await syncApplication({
      manifest: buildBaseManifest({
        appId: APP_ID,
        roleId: APP_ROLE_ID,
        overrides: {
          connectionProviders: [
            {
              universalIdentifier: APP_PROVIDER_ID,
              name: 'checked-provider',
              displayName: 'Checked provider',
              type: 'oauth',
              oauth: {
                authorizationEndpoint: 'https://checked.example.com/authorize',
                tokenEndpoint: 'https://checked.example.com/token',
                scopes: ['read'],
                clientIdVariable: 'CHECKED_CLIENT_ID',
                clientSecretVariable: 'CHECKED_CLIENT_SECRET',
              },
            },
          ],
        },
      }),
      expectToFail: false,
    });

    jest.useRealTimers();

    const [provider] = await findConnectionProvidersByApplication(APP_ID);

    assertIsDefinedOrThrow(provider);
    applicationDbId = provider.applicationId;
    connectionProviderDbId = provider.id;

    await insertConnection({
      id: SHARED_CONNECTION_ID,
      scope: 'WORKSPACE',
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.TIM,
      connectionProviderId: provider.id,
    });
    await insertConnection({
      id: PRIVATE_CONNECTION_OF_TIM_ID,
      scope: 'USER',
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.TIM,
      connectionProviderId: provider.id,
    });
  }, 180000);

  afterAll(async () => {
    await globalThis.testDataSource.query(
      `DELETE FROM core."connectedAccount"
        WHERE "workspaceId" = $1 AND "applicationId" = $2`,
      [SEED_APPLE_WORKSPACE_ID, applicationDbId],
    );

    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APP_ID,
    });
  }, 120000);

  const connectionChecks = () =>
    connectionChecksQueryFactory({
      input: { connectionProviderId: connectionProviderDbId },
    });

  it('returns no result when the provider declares no check', async () => {
    const response = await makeMetadataApiRequest(connectionChecks());

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.connectionChecks).toEqual([]);
  });

  it('returns a not found error for an unknown provider', async () => {
    const response = await makeMetadataApiRequest(
      connectionChecksQueryFactory({
        input: { connectionProviderId: uuidv4() },
      }),
    );

    expect(response.body.errors?.[0]?.extensions?.code).toBe('NOT_FOUND');
  });

  describe('when the provider declares a check', () => {
    // The referenced function does not exist, so every check reads as unknown.
    beforeAll(async () => {
      await globalThis.testDataSource.query(
        `UPDATE core."connectionProvider"
            SET "checkConnectionLogicFunctionUniversalIdentifier" = $1
          WHERE id = $2`,
        [uuidv4(), connectionProviderDbId],
      );
    });

    it("checks the shared connection but not another member's private one", async () => {
      const response = await makeMetadataApiRequest(connectionChecks());

      expect(response.body.errors).toBeUndefined();
      expect(response.body.data.connectionChecks).toEqual([
        {
          connectedAccountId: SHARED_CONNECTION_ID,
          result: { status: 'UNKNOWN' },
        },
      ]);
    });

    it('leaves out the shared connection for a member without the Workspace Apps permission', async () => {
      const response =
        await makeMetadataApiRequestWithMemberRole(connectionChecks());

      expect(response.body.errors).toBeUndefined();
      expect(response.body.data.connectionChecks).toEqual([]);
    });
  });
});
