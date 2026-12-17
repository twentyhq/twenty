import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { findWorkspaceCustomApplicationUniversalIdentifier } from 'test/integration/metadata/suites/application/utils/find-workspace-custom-application-universal-identifier.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { getApplicationGrantRoleUniversalIdentifier } from 'twenty-shared/application';

const OWNER_APP_ID = 'a1b2c3d4-0034-4000-a000-000000000001';
const OWNER_APP_ROLE_ID = 'a1b2c3d4-0034-4000-a000-000000000002';
const GRANTED_APP_ID = 'a1b2c3d4-0034-4000-a000-000000000011';
const GRANTED_APP_ROLE_ID = 'a1b2c3d4-0034-4000-a000-000000000012';

describe('Sync application should fail when another application owns its grant role identifier', () => {
  beforeAll(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: OWNER_APP_ID,
      name: 'Grant Role Identifier Owner App',
      description: 'App declaring a role before the granted app is registered',
      sourcePath: 'test-grant-role-identifier-owner',
    });

    const workspaceCustomApplicationUniversalIdentifier =
      await findWorkspaceCustomApplicationUniversalIdentifier(
        APPLE_JANE_ADMIN_ACCESS_TOKEN,
      );

    await syncApplication({
      manifest: buildBaseManifest({
        appId: OWNER_APP_ID,
        roleId: OWNER_APP_ROLE_ID,
        overrides: {
          roles: [
            {
              universalIdentifier: OWNER_APP_ROLE_ID,
              label: 'Grant Role Identifier Owner Default Role',
              description: 'Default role of the owner app',
            },
            {
              universalIdentifier: getApplicationGrantRoleUniversalIdentifier({
                grantedApplicationUniversalIdentifier: GRANTED_APP_ID,
                workspaceCustomApplicationUniversalIdentifier,
              }),
              label: 'Role At A Future Grant Identifier',
              canBeAssignedToUsers: false,
              canBeAssignedToApiKeys: false,
              description: 'Declared before the granted app is registered',
            },
          ],
        },
      }),
      expectToFail: false,
    });

    await setupApplicationForSync({
      applicationUniversalIdentifier: GRANTED_APP_ID,
      name: 'Granted App',
      description: 'App whose grant role identifier is taken',
      sourcePath: 'test-grant-role-identifier-granted',
    });
  }, 120000);

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: GRANTED_APP_ID,
    });
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: OWNER_APP_ID,
    });
  });

  it('should fail and name the application owning the role', async () => {
    const { errors } = await syncApplication({
      manifest: buildBaseManifest({
        appId: GRANTED_APP_ID,
        roleId: GRANTED_APP_ROLE_ID,
        overrides: {
          roles: [
            {
              universalIdentifier: GRANTED_APP_ROLE_ID,
              label: 'Granted App Default Role',
              description: 'Default role of the granted app',
            },
          ],
        },
      }),
      expectToFail: true,
    });

    expectOneNotInternalServerErrorSnapshot({ errors });
  }, 60000);
});
