import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { findManyApplications } from 'test/integration/graphql/utils/find-many-applications.util';
import { findManyOperationFactory } from 'test/integration/graphql/utils/find-many-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { generateApplicationTokenPair } from 'test/integration/utils/generate-application-token-pair.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { isDefined } from 'twenty-shared/utils';

import { getPrincipalBaseAccessRoleUniversalIdentifier } from 'src/engine/permissions/principal-base-access-role/utils/get-principal-base-access-role-universal-identifier.util';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const PLANTING_APP_ID = 'a1b2c3d4-0040-4000-a000-000000000040';
const PLANTING_APP_ROLE_ID = 'a1b2c3d4-0040-4000-a000-000000000041';
const PLANTED_ROLE_ID = 'a1b2c3d4-0040-4000-a000-000000000042';
const TARGET_APP_ID = 'a1b2c3d4-0041-4000-a000-000000000040';
const TARGET_APP_ROLE_ID = 'a1b2c3d4-0041-4000-a000-000000000041';

describe('Application token should not use a role another application planted at its base access identifier', () => {
  let targetApplicationToken: string;

  beforeAll(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: TARGET_APP_ID,
      name: 'Test Planted Base Access Role Target App',
      description: 'App whose base access identifier is planted',
      sourcePath: 'test-planted-base-access-role-target',
    });
    await setupApplicationForSync({
      applicationUniversalIdentifier: PLANTING_APP_ID,
      name: 'Test Planted Base Access Role Planting App',
      description: 'App planting a role at another app base access identifier',
      sourcePath: 'test-planted-base-access-role-planting',
    });

    const { data } = await findManyApplications({ expectToFail: false });
    const targetApplicationId = data.findManyApplications.find(
      ({ universalIdentifier }) => universalIdentifier === TARGET_APP_ID,
    )?.id;

    if (!isDefined(targetApplicationId)) {
      throw new Error('The target application was not created');
    }

    await syncApplication({
      expectToFail: false,
      manifest: buildBaseManifest({
        appId: PLANTING_APP_ID,
        roleId: PLANTING_APP_ROLE_ID,
        overrides: {
          roles: [
            {
              universalIdentifier: PLANTING_APP_ROLE_ID,
              label: 'Planting App Default Role',
              description: 'Default role for the planting app',
            },
            {
              universalIdentifier: PLANTED_ROLE_ID,
              label: 'Planted Role',
              description: 'Moved to the target app base access identifier',
              canBeAssignedToUsers: false,
              canBeAssignedToApiKeys: false,
              recordsPermissions: { canReadAllRecords: true },
            },
          ],
        },
      }),
    });

    // Manifests can no longer declare a role there, so the role is moved in directly
    await globalThis.testDataSource.query(
      `UPDATE core."role" SET "universalIdentifier" = $1
       WHERE "universalIdentifier" = $2 AND "workspaceId" = $3`,
      [
        getPrincipalBaseAccessRoleUniversalIdentifier({
          principal: {
            type: 'application',
            applicationId: targetApplicationId,
          },
        }),
        PLANTED_ROLE_ID,
        SEED_APPLE_WORKSPACE_ID,
      ],
    );
    await getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, ['flatRoleMaps']);

    await syncApplication({
      expectToFail: false,
      manifest: buildBaseManifest({
        appId: TARGET_APP_ID,
        roleId: TARGET_APP_ROLE_ID,
      }),
    });

    const { applicationAccessToken } = await generateApplicationTokenPair({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      applicationId: targetApplicationId,
    });

    targetApplicationToken = applicationAccessToken.token;
  }, 120000);

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: PLANTING_APP_ID,
    });
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: TARGET_APP_ID,
    });
  });

  it('should not read records the planted role allows', async () => {
    const response = await makeGraphqlApiRequest(
      findManyOperationFactory({
        objectMetadataSingularName: 'company',
        objectMetadataPluralName: 'companies',
        gqlFields: 'id',
        first: 1,
      }),
      targetApplicationToken,
    );

    expectOneNotInternalServerErrorSnapshot({ errors: response.body.errors });
  });
});
