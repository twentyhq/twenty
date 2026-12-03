import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';

import { APP_DEVELOPER_ROLE_UNIVERSAL_IDENTIFIER } from 'src/engine/metadata-modules/role/constants/app-developer-role-universal-identifier.constant';

const TEST_APP_ID = 'a1b2c3d4-0031-4000-a000-000000000001';

describe('Sync application should fail when a role uses a reserved identifier', () => {
  beforeAll(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: TEST_APP_ID,
      name: 'Test Reserved Role Identifier App',
      description: 'App for testing reserved role identifiers',
      sourcePath: 'test-reserved-role-identifier',
    });
  }, 60000);

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: TEST_APP_ID,
    });
  });

  it('should fail when a role uses the App developer role identifier', async () => {
    const { errors } = await syncApplication({
      manifest: buildBaseManifest({
        appId: TEST_APP_ID,
        roleId: APP_DEVELOPER_ROLE_UNIVERSAL_IDENTIFIER,
      }),
      expectToFail: true,
    });

    expectOneNotInternalServerErrorSnapshot({ errors });

    const roles = await global.testDataSource.query<{ id: string }[]>(
      `SELECT id FROM core."role" WHERE "universalIdentifier" = $1`,
      [APP_DEVELOPER_ROLE_UNIVERSAL_IDENTIFIER],
    );

    expect(roles).toEqual([]);
  }, 60000);
});
