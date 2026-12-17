import { findManyApplications } from 'test/integration/graphql/utils/find-many-applications.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { findWorkspaceCustomApplicationUniversalIdentifier } from 'test/integration/metadata/suites/application/utils/find-workspace-custom-application-universal-identifier.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { getApplicationGrantRoleUniversalIdentifier } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { getPrincipalBaseAccessRoleUniversalIdentifier } from 'src/engine/permissions/principal-base-access-role/utils/get-principal-base-access-role-universal-identifier.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const TEST_APP_ID = 'a1b2c3d4-0035-4000-a000-000000000001';
const TEST_APP_ROLE_ID = 'a1b2c3d4-0035-4000-a000-000000000002';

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

  beforeAll(async () => {
    await setupAndSyncApplication({
      applicationUniversalIdentifier: TEST_APP_ID,
      roleUniversalIdentifier: TEST_APP_ROLE_ID,
      name: 'Base Access Role Test App',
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
  }, 120000);

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: TEST_APP_ID,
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
});
