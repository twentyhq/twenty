import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { findOneApplication } from 'test/integration/metadata/suites/application/utils/find-one-application.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { updateApplication } from 'test/integration/metadata/suites/application/utils/update-application.util';

import {
  SEED_APPLE_WORKSPACE_ID,
  SEED_YCOMBINATOR_WORKSPACE_ID,
} from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const APP_UNIVERSAL_IDENTIFIER = '7e2a9c4b-1d3f-4a6e-8b5c-9f0e1d2c3b4a';
const ROLE_UNIVERSAL_IDENTIFIER = '8f3b0d5c-2e4a-4b7f-9c6d-0a1f2e3d4c5b';

const findAutoUpgradeState = async () => {
  const { data } = await findOneApplication({
    input: { universalIdentifier: APP_UNIVERSAL_IDENTIFIER },
    gqlFields: 'id autoUpgrade isAutoUpgradeForced',
    expectToFail: false,
  });

  return data.findOneApplication;
};

const setRegistrationOwnerWorkspace = async (ownerWorkspaceId: string) => {
  await globalThis.testDataSource.query(
    `UPDATE core."applicationRegistration" SET "workspaceId" = $1 WHERE "universalIdentifier" = $2`,
    [ownerWorkspaceId, APP_UNIVERSAL_IDENTIFIER],
  );
};

describe('Disabling auto-upgrade of an application in its owner workspace (integration)', () => {
  beforeAll(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: APP_UNIVERSAL_IDENTIFIER,
      name: 'Owner Auto Upgrade App',
      description: 'App installed in the workspace owning its registration',
      sourcePath: 'owner-auto-upgrade-app',
    });

    await syncApplication({
      manifest: buildBaseManifest({
        appId: APP_UNIVERSAL_IDENTIFIER,
        roleId: ROLE_UNIVERSAL_IDENTIFIER,
      }),
      expectToFail: false,
    });
  }, 60000);

  afterAll(async () => {
    await setRegistrationOwnerWorkspace(SEED_APPLE_WORKSPACE_ID);
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APP_UNIVERSAL_IDENTIFIER,
    });
  }, 60000);

  it('flags auto-upgrade as forced', async () => {
    expect(await findAutoUpgradeState()).toMatchObject({
      isAutoUpgradeForced: true,
    });
  });

  it('refuses to disable auto-upgrade', async () => {
    const { id } = await findAutoUpgradeState();

    const { errors } = await updateApplication({
      input: { id, autoUpgrade: false },
      expectToFail: true,
    });

    expect(errors).toHaveLength(1);
    expect(errors[0].extensions.code).toBe('FORBIDDEN');
  });

  it('lets another workspace own the registration and disable auto-upgrade here', async () => {
    await setRegistrationOwnerWorkspace(SEED_YCOMBINATOR_WORKSPACE_ID);

    const { id } = await findAutoUpgradeState();

    await updateApplication({
      input: { id, autoUpgrade: true },
      expectToFail: false,
    });

    const { errors } = await updateApplication({
      input: { id, autoUpgrade: false },
      expectToFail: false,
    });

    expect(errors).toBeUndefined();
    expect(await findAutoUpgradeState()).toMatchObject({
      autoUpgrade: false,
      isAutoUpgradeForced: false,
    });
  });
});
