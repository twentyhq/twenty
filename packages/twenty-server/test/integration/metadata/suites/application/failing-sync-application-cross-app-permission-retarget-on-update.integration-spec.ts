import { SystemPermissionFlag } from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { findWorkspaceCustomApplicationUniversalIdentifier } from 'test/integration/metadata/suites/application/utils/find-workspace-custom-application-universal-identifier.util';
import { maskWorkspaceCustomApplicationUniversalIdentifier } from 'test/integration/metadata/suites/application/utils/mask-workspace-custom-application-universal-identifier.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';

import { ADMIN_ROLE_UNIVERSAL_IDENTIFIER } from 'src/engine/metadata-modules/role/constants/admin-role-universal-identifier.constant';

const TEST_APP_ID = 'a1b2c3d4-0020-4000-a000-000000000010';
const TEST_ROLE_ID = 'a1b2c3d4-0020-4000-a000-000000000011';
const TEST_OBJECT_PERMISSION_ID = 'a1b2c3d4-0020-4000-a000-000000000013';

const COMPANY_OBJECT_ID = STANDARD_OBJECTS.company.universalIdentifier;

describe('Sync application should fail when retargeting existing permissions to a standard role on update', () => {
  let workspaceCustomApplicationUniversalIdentifier: string;

  beforeAll(async () => {
    workspaceCustomApplicationUniversalIdentifier =
      await findWorkspaceCustomApplicationUniversalIdentifier(
        APPLE_JANE_ADMIN_ACCESS_TOKEN,
      );

    await setupApplicationForSync({
      applicationUniversalIdentifier: TEST_APP_ID,
      name: 'Test Cross App Permission Retarget App',
      description: 'App for testing cross-app permission retargeting on update',
      sourcePath: 'test-cross-app-retarget',
    });
  }, 60000);

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: TEST_APP_ID,
    });
  });

  it('should fail when retargeting a permission flag from own role to the standard admin role', async () => {
    const initialManifest = buildBaseManifest({
      appId: TEST_APP_ID,
      roleId: TEST_ROLE_ID,
      overrides: {
        roles: [
          {
            universalIdentifier: TEST_ROLE_ID,
            label: 'App Default Role',
            description: 'Default role for the test app',
            permissionFlagUniversalIdentifiers: [
              SystemPermissionFlag.WORKSPACE,
            ],
          },
        ],
      },
    });

    await syncApplication({
      manifest: initialManifest,
      expectToFail: false,
    });

    const retargetManifest = buildBaseManifest({
      appId: TEST_APP_ID,
      roleId: TEST_ROLE_ID,
      overrides: {
        roles: [
          {
            universalIdentifier: TEST_ROLE_ID,
            label: 'App Default Role',
            description: 'Default role for the test app',
          },
          {
            universalIdentifier: ADMIN_ROLE_UNIVERSAL_IDENTIFIER,
            label: 'Admin',
            canBeAssignedToUsers: false,
            canBeAssignedToApiKeys: false,
            description: 'Attempts to retarget permission flag to admin role',
            permissionFlagUniversalIdentifiers: [
              SystemPermissionFlag.WORKSPACE,
            ],
          },
        ],
      },
    });

    const { errors } = await syncApplication({
      manifest: retargetManifest,
      expectToFail: true,
    });

    expectOneNotInternalServerErrorSnapshot({
      errors: maskWorkspaceCustomApplicationUniversalIdentifier({
        errors,
        workspaceCustomApplicationUniversalIdentifier,
      }),
    });
  }, 60000);

  it('should fail when retargeting an object permission from own role to the standard admin role', async () => {
    const initialManifest = buildBaseManifest({
      appId: TEST_APP_ID,
      roleId: TEST_ROLE_ID,
      overrides: {
        roles: [
          {
            universalIdentifier: TEST_ROLE_ID,
            label: 'App Default Role',
            description: 'Default role for the test app',
            objectPermissions: [
              {
                universalIdentifier: TEST_OBJECT_PERMISSION_ID,
                objectUniversalIdentifier: COMPANY_OBJECT_ID,
              },
            ],
          },
        ],
      },
    });

    await syncApplication({
      manifest: initialManifest,
      expectToFail: false,
    });

    const retargetManifest = buildBaseManifest({
      appId: TEST_APP_ID,
      roleId: TEST_ROLE_ID,
      overrides: {
        roles: [
          {
            universalIdentifier: TEST_ROLE_ID,
            label: 'App Default Role',
            description: 'Default role for the test app',
          },
          {
            universalIdentifier: ADMIN_ROLE_UNIVERSAL_IDENTIFIER,
            label: 'Admin',
            canBeAssignedToUsers: false,
            canBeAssignedToApiKeys: false,
            description: 'Attempts to retarget object permission to admin role',
            objectPermissions: [
              {
                universalIdentifier: TEST_OBJECT_PERMISSION_ID,
                objectUniversalIdentifier: COMPANY_OBJECT_ID,
              },
            ],
          },
        ],
      },
    });

    const { errors } = await syncApplication({
      manifest: retargetManifest,
      expectToFail: true,
    });

    expectOneNotInternalServerErrorSnapshot({
      errors: maskWorkspaceCustomApplicationUniversalIdentifier({
        errors,
        workspaceCustomApplicationUniversalIdentifier,
      }),
    });
  }, 60000);
});
