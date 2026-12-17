import { findManyApplications } from 'test/integration/graphql/utils/find-many-applications.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { findWorkspaceCustomApplicationUniversalIdentifier } from 'test/integration/metadata/suites/application/utils/find-workspace-custom-application-universal-identifier.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { uninstallApplication } from 'test/integration/metadata/suites/application/utils/uninstall-application.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { getApplicationGrantRoleUniversalIdentifier } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { getPrincipalBaseAccessRoleUniversalIdentifier } from 'src/engine/permissions/principal-base-access-role/utils/get-principal-base-access-role-universal-identifier.util';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const TEST_APP_ID = 'a1b2c3d4-0035-4000-a000-000000000001';
const TEST_APP_ROLE_ID = 'a1b2c3d4-0035-4000-a000-000000000002';
const OTHER_APP_ID = 'a1b2c3d4-0035-4000-a000-000000000011';
const OTHER_APP_ROLE_ID = 'a1b2c3d4-0035-4000-a000-000000000012';

type StoredRole = {
  universalIdentifier: string;
  applicationId: string;
  isSystemSideEffect: boolean;
  createdAt: Date;
};

const findStoredRole = async (
  universalIdentifier: string,
): Promise<StoredRole | undefined> => {
  const [storedRole] = await globalThis.testDataSource.query<StoredRole[]>(
    `SELECT "universalIdentifier", "applicationId", "isSystemSideEffect", "createdAt"
     FROM core."role"
     WHERE "universalIdentifier" = $1 AND "workspaceId" = $2`,
    [universalIdentifier, SEED_APPLE_WORKSPACE_ID],
  );

  return storedRole;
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
    description: 'App for testing its base access role',
    sourcePath: `test-base-access-role-${applicationUniversalIdentifier}`,
  });

  await syncApplication({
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
    expectToFail: false,
  });
};

describe('Application base access role', () => {
  let testApplicationBaseAccessRoleUniversalIdentifier: string;
  let workspaceCustomApplicationId: string;
  let otherApplicationId: string;

  beforeAll(async () => {
    await setupAndSyncApplication({
      applicationUniversalIdentifier: TEST_APP_ID,
      roleUniversalIdentifier: TEST_APP_ROLE_ID,
      name: 'Base Access Role Test App',
    });
    await setupAndSyncApplication({
      applicationUniversalIdentifier: OTHER_APP_ID,
      roleUniversalIdentifier: OTHER_APP_ROLE_ID,
      name: 'Base Access Role Other App',
    });

    testApplicationBaseAccessRoleUniversalIdentifier =
      getPrincipalBaseAccessRoleUniversalIdentifier({
        principal: {
          type: 'application',
          applicationId: await findApplicationIdOrThrow(TEST_APP_ID),
        },
      });
    workspaceCustomApplicationId = await findApplicationIdOrThrow(
      await findWorkspaceCustomApplicationUniversalIdentifier(
        APPLE_JANE_ADMIN_ACCESS_TOKEN,
      ),
    );
    otherApplicationId = await findApplicationIdOrThrow(OTHER_APP_ID);
  }, 120000);

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: TEST_APP_ID,
    });
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: OTHER_APP_ID,
    });
  });

  it('should create the base access role in the migration that creates the grant role', async () => {
    const baseAccessRole = await findStoredRole(
      testApplicationBaseAccessRoleUniversalIdentifier,
    );
    const grantRole = await findStoredRole(
      getApplicationGrantRoleUniversalIdentifier({
        grantedApplicationUniversalIdentifier: TEST_APP_ID,
        workspaceCustomApplicationUniversalIdentifier:
          await findWorkspaceCustomApplicationUniversalIdentifier(
            APPLE_JANE_ADMIN_ACCESS_TOKEN,
          ),
      }),
    );

    expect(baseAccessRole).toMatchObject({
      applicationId: workspaceCustomApplicationId,
      isSystemSideEffect: true,
    });
    expect(baseAccessRole?.createdAt).toEqual(grantRole?.createdAt);
  });

  it('should uninstall when another application owns the role at its base access role identifier', async () => {
    await waitForAllJobsToFinish();

    await globalThis.testDataSource.query(
      `UPDATE core."role"
       SET "applicationId" = $1, "isSystemSideEffect" = false
       WHERE "universalIdentifier" = $2 AND "workspaceId" = $3`,
      [
        otherApplicationId,
        testApplicationBaseAccessRoleUniversalIdentifier,
        SEED_APPLE_WORKSPACE_ID,
      ],
    );
    await getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, ['flatRoleMaps']);

    await uninstallApplication({
      universalIdentifier: TEST_APP_ID,
      expectToFail: false,
    });

    expect(
      await findStoredRole(testApplicationBaseAccessRoleUniversalIdentifier),
    ).toMatchObject({ applicationId: otherApplicationId });
  });
});
