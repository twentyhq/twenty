import { findManyApplications } from 'test/integration/graphql/utils/find-many-applications.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { uninstallApplication } from 'test/integration/metadata/suites/application/utils/uninstall-application.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { isDefined } from 'twenty-shared/utils';

import { getPrincipalBaseAccessRoleUniversalIdentifier } from 'src/engine/permissions/principal-base-access-role/utils/get-principal-base-access-role-universal-identifier.util';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const TARGET_APP_ID = 'a1b2c3d4-0042-4000-a000-000000000040';
const TARGET_APP_ROLE_ID = 'a1b2c3d4-0042-4000-a000-000000000041';
const OWNER_APP_ID = 'a1b2c3d4-0043-4000-a000-000000000040';
const OWNER_APP_ROLE_ID = 'a1b2c3d4-0043-4000-a000-000000000041';

const findStoredRoleApplicationId = async (
  universalIdentifier: string,
): Promise<string | undefined> => {
  const [storedRole] = await globalThis.testDataSource.query<
    { applicationId: string }[]
  >(
    `SELECT "applicationId" FROM core."role"
     WHERE "universalIdentifier" = $1 AND "workspaceId" = $2`,
    [universalIdentifier, SEED_APPLE_WORKSPACE_ID],
  );

  return storedRole?.applicationId;
};

const findApplicationIdOrThrow = async (
  applicationUniversalIdentifier: string,
): Promise<string> => {
  const { data } = await findManyApplications({ expectToFail: false });
  const applicationId = data.findManyApplications.find(
    ({ universalIdentifier }) =>
      universalIdentifier === applicationUniversalIdentifier,
  )?.id;

  if (!isDefined(applicationId)) {
    throw new Error(`Application ${applicationUniversalIdentifier} not found`);
  }

  return applicationId;
};

const setupAndSyncApplication = async ({
  applicationUniversalIdentifier,
  roleUniversalIdentifier,
  name,
}: {
  applicationUniversalIdentifier: string;
  roleUniversalIdentifier: string;
  name: string;
}) => {
  await setupApplicationForSync({
    applicationUniversalIdentifier,
    name,
    description: 'App for testing its base access role uninstall',
    sourcePath: `test-uninstall-planted-base-access-role-${applicationUniversalIdentifier}`,
  });

  await syncApplication({
    expectToFail: false,
    manifest: buildBaseManifest({
      appId: applicationUniversalIdentifier,
      roleId: roleUniversalIdentifier,
      overrides: {
        roles: [
          {
            universalIdentifier: roleUniversalIdentifier,
            label: `${name} Default Role`,
            description: 'Default role of the test app',
          },
        ],
      },
    }),
  });
};

describe('Application uninstall should not delete a role another application holds at its base access identifier', () => {
  let targetApplicationBaseAccessRoleUniversalIdentifier: string;
  let ownerApplicationId: string;

  beforeAll(async () => {
    await setupAndSyncApplication({
      applicationUniversalIdentifier: TARGET_APP_ID,
      roleUniversalIdentifier: TARGET_APP_ROLE_ID,
      name: 'Test Uninstall Planted Base Access Role Target App',
    });
    await setupAndSyncApplication({
      applicationUniversalIdentifier: OWNER_APP_ID,
      roleUniversalIdentifier: OWNER_APP_ROLE_ID,
      name: 'Test Uninstall Planted Base Access Role Owner App',
    });

    targetApplicationBaseAccessRoleUniversalIdentifier =
      getPrincipalBaseAccessRoleUniversalIdentifier({
        principal: {
          type: 'application',
          applicationId: await findApplicationIdOrThrow(TARGET_APP_ID),
        },
      });
    ownerApplicationId = await findApplicationIdOrThrow(OWNER_APP_ID);

    jest.useRealTimers();
    await waitForAllJobsToFinish();

    await globalThis.testDataSource.query(
      `UPDATE core."role"
       SET "applicationId" = $1, "isSystemSideEffect" = false
       WHERE "universalIdentifier" = $2 AND "workspaceId" = $3`,
      [
        ownerApplicationId,
        targetApplicationBaseAccessRoleUniversalIdentifier,
        SEED_APPLE_WORKSPACE_ID,
      ],
    );
    await getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, ['flatRoleMaps']);
  }, 120000);

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: TARGET_APP_ID,
    });
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: OWNER_APP_ID,
    });
  });

  it('should uninstall the target application and leave the role with its owner', async () => {
    await uninstallApplication({
      universalIdentifier: TARGET_APP_ID,
      expectToFail: false,
    });

    expect(
      await findStoredRoleApplicationId(
        targetApplicationBaseAccessRoleUniversalIdentifier,
      ),
    ).toBe(ownerApplicationId);
  });
});
