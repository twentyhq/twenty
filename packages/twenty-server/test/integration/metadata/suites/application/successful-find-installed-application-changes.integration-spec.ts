import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import {
  createWorkspaceCustomApplicationSyncWorkspace,
  type WorkspaceCustomApplicationSyncWorkspace,
} from 'test/integration/metadata/suites/application/utils/create-workspace-custom-application-sync-workspace.util';
import { findInstalledApplicationChanges } from 'test/integration/metadata/suites/application/utils/find-installed-application-changes.util';
import { installApplication } from 'test/integration/metadata/suites/application/utils/install-application.util';
import { insertCatalogApplicationRegistration } from 'test/integration/metadata/suites/application/utils/insert-catalog-application-registration.util';
import { stubNpmApplicationPackage } from 'test/integration/metadata/suites/application/utils/stub-npm-application-package.util';
import { type NpmRegistryStub } from 'test/integration/metadata/suites/application/utils/stub-npm-registry.util';
import { loginAsTwentyCli } from 'test/integration/metadata/suites/application/utils/login-as-twenty-cli.util';
import { setApplicationAutoUpgrade } from 'test/integration/metadata/suites/application/utils/set-application-auto-upgrade.util';
import { triggerUninstallApplication } from 'test/integration/metadata/suites/application/utils/trigger-uninstall-application.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { waitForDeferredWorkspaceOperationsOrThrow } from 'test/integration/utils/wait-for-deferred-workspace-operations-or-throw.util';
import { INSTALLED_APPLICATION_AUTO_UPGRADE_VERSION } from 'twenty-shared/application';
import { FeatureFlagKey } from 'twenty-shared/types';

import { InstalledApplicationChangeType } from 'src/engine/core-modules/application/enums/installed-application-change-type.enum';

const PACKAGE_NAME = '@twenty-test/declared-app';
const APP_NAME = 'Declared App';
const APP_ID = 'e7b1c2d6-0001-4000-a000-000000000001';
const ROLE_ID = 'e7b1c2d6-0002-4000-a000-000000000002';
const PINNED_VERSION = '1.0.0';
const LATEST_VERSION = '1.1.0';

describe('Find installed application changes should succeed', () => {
  let workspace: WorkspaceCustomApplicationSyncWorkspace | undefined;
  let accessToken: string;
  let customApplicationUniversalIdentifier: string;
  let registryStub: NpmRegistryStub | undefined;

  const findChanges = async ({
    installedApplications,
    inferDeletionFromMissingEntities,
  }: {
    installedApplications: { universalIdentifier: string; version?: string }[];
    inferDeletionFromMissingEntities?: boolean;
  }) => {
    const { data, errors } = await findInstalledApplicationChanges({
      input: {
        universalIdentifier: customApplicationUniversalIdentifier,
        installedApplications,
        inferDeletionFromMissingEntities,
      },
      token: accessToken,
      expectToFail: false,
    });

    expect(errors).toBeUndefined();

    return data.findInstalledApplicationChanges;
  };

  const setInstalledApplicationsFeatureFlag = (value: boolean) =>
    updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_INSTALLED_APPLICATIONS_AS_CODE_ENABLED,
      value,
      workspaceId: workspace!.workspaceId,
      expectToFail: false,
    });

  const setAutoUpgrade = (autoUpgrade: boolean) =>
    setApplicationAutoUpgrade({
      universalIdentifier: APP_ID,
      workspaceId: workspace!.workspaceId,
      autoUpgrade,
      token: accessToken,
    });

  const setLatestRequiredServerVersionRange = (
    requiredServerVersionRange: string | undefined,
  ) =>
    globalThis.testDataSource.query(
      `UPDATE core."applicationRegistration" SET manifest = $2 WHERE "universalIdentifier" = $1`,
      [APP_ID, JSON.stringify({ application: { requiredServerVersionRange } })],
    );

  const installVersion = async (version: string) => {
    registryStub = await stubNpmApplicationPackage({
      packageName: PACKAGE_NAME,
      version,
      manifest: buildBaseManifest({ appId: APP_ID, roleId: ROLE_ID }),
    });

    const { errors } = await installApplication({
      input: { universalIdentifier: APP_ID, version },
      token: accessToken,
      expectToFail: false,
    });

    expect(errors).toBeUndefined();

    await waitForAllJobsToFinish();
    await waitForDeferredWorkspaceOperationsOrThrow();
  };

  beforeAll(async () => {
    jest.useRealTimers();

    workspace = await createWorkspaceCustomApplicationSyncWorkspace();
    accessToken = workspace.accessToken;
    customApplicationUniversalIdentifier =
      workspace.manifest.application.universalIdentifier;

    await setInstalledApplicationsFeatureFlag(true);
    // Pruning must leave the OAuth client this adds to the workspace alone
    await loginAsTwentyCli(accessToken);

    await insertCatalogApplicationRegistration({
      universalIdentifier: APP_ID,
      name: APP_NAME,
      sourcePackage: PACKAGE_NAME,
      latestAvailableVersion: LATEST_VERSION,
      manifest: { application: { requestedCapabilities: ['microphone'] } },
    });
  }, 120000);

  afterEach(() => {
    registryStub?.restore();
    registryStub = undefined;
  });

  afterAll(async () => {
    await workspace?.deleteWorkspace();
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APP_ID,
    });
    jest.useFakeTimers();
  }, 60000);

  it('to list a missing application with the capabilities it requests, without installing it', async () => {
    const installedApplications = [
      { universalIdentifier: APP_ID, version: PINNED_VERSION },
    ];
    const expectedChanges = [
      {
        type: InstalledApplicationChangeType.INSTALL,
        universalIdentifier: APP_ID,
        name: APP_NAME,
        currentVersion: null,
        targetVersion: PINNED_VERSION,
        requestedCapabilities: ['microphone'],
      },
      {
        type: InstalledApplicationChangeType.DISABLE_AUTO_UPGRADE,
        universalIdentifier: APP_ID,
        name: APP_NAME,
        currentVersion: null,
        targetVersion: null,
        requestedCapabilities: [],
      },
    ];

    expect(await findChanges({ installedApplications })).toEqual(
      expectedChanges,
    );
    expect(await findChanges({ installedApplications })).toEqual(
      expectedChanges,
    );
  }, 60000);

  // Installing a listed application already turns auto-upgrade on
  it.each([
    { title: 'without a version', version: undefined },
    {
      title: 'with auto-upgrade',
      version: INSTALLED_APPLICATION_AUTO_UPGRADE_VERSION,
    },
  ])(
    'to target the latest version of a missing application declared $title',
    async ({ version }) => {
      expect(
        await findChanges({
          installedApplications: [{ universalIdentifier: APP_ID, version }],
        }),
      ).toEqual([
        expect.objectContaining({
          type: InstalledApplicationChangeType.INSTALL,
          targetVersion: LATEST_VERSION,
        }),
      ]);
    },
    60000,
  );

  it('to turn auto-upgrade off once the pinned version is installed', async () => {
    const installedApplications = [
      { universalIdentifier: APP_ID, version: PINNED_VERSION },
    ];

    await installVersion(PINNED_VERSION);

    expect(await findChanges({ installedApplications })).toEqual([
      expect.objectContaining({
        type: InstalledApplicationChangeType.DISABLE_AUTO_UPGRADE,
        currentVersion: PINNED_VERSION,
        targetVersion: null,
      }),
    ]);
    expect(
      await findChanges({
        installedApplications: [{ universalIdentifier: APP_ID }],
      }),
    ).toEqual([]);

    await setAutoUpgrade(false);

    expect(await findChanges({ installedApplications })).toEqual([]);
    expect(
      await findChanges({
        installedApplications: [{ universalIdentifier: APP_ID }],
      }),
    ).toEqual([]);
  }, 120000);

  it('to turn auto-upgrade on and upgrade an application declared with auto-upgrade', async () => {
    const installedApplications = [
      {
        universalIdentifier: APP_ID,
        version: INSTALLED_APPLICATION_AUTO_UPGRADE_VERSION,
      },
    ];
    const upgrade = expect.objectContaining({
      type: InstalledApplicationChangeType.UPGRADE,
      currentVersion: PINNED_VERSION,
      targetVersion: LATEST_VERSION,
    });

    expect(await findChanges({ installedApplications })).toEqual([
      expect.objectContaining({
        type: InstalledApplicationChangeType.ENABLE_AUTO_UPGRADE,
        currentVersion: PINNED_VERSION,
      }),
      upgrade,
    ]);

    await setAutoUpgrade(true);

    expect(await findChanges({ installedApplications })).toEqual([upgrade]);

    await setLatestRequiredServerVersionRange('>=999.0.0');

    expect(await findChanges({ installedApplications })).toEqual([]);

    await setLatestRequiredServerVersionRange(undefined);
    await setAutoUpgrade(false);
  }, 120000);

  it('to upgrade an application to a newer pinned version', async () => {
    const installedApplications = [
      { universalIdentifier: APP_ID, version: LATEST_VERSION },
    ];

    expect(await findChanges({ installedApplications })).toEqual([
      expect.objectContaining({
        type: InstalledApplicationChangeType.UPGRADE,
        currentVersion: PINNED_VERSION,
        targetVersion: LATEST_VERSION,
      }),
    ]);

    await installVersion(LATEST_VERSION);

    // The upgrade leaves the setting as it was
    expect(await findChanges({ installedApplications })).toEqual([]);
  }, 120000);

  it('to find nothing for an application with auto-upgrade already at its latest version', async () => {
    await setAutoUpgrade(true);

    expect(
      await findChanges({
        installedApplications: [
          {
            universalIdentifier: APP_ID,
            version: INSTALLED_APPLICATION_AUTO_UPGRADE_VERSION,
          },
        ],
      }),
    ).toEqual([]);
  }, 60000);

  it('to uninstall nothing when the feature flag is off', async () => {
    await setInstalledApplicationsFeatureFlag(false);

    expect(
      await findChanges({
        installedApplications: [],
        inferDeletionFromMissingEntities: true,
      }),
    ).toEqual([]);

    await setInstalledApplicationsFeatureFlag(true);
  }, 60000);

  it('to uninstall an undeclared application only when deletions are inferred', async () => {
    expect(await findChanges({ installedApplications: [] })).toEqual([]);
    expect(
      await findChanges({
        installedApplications: [],
        inferDeletionFromMissingEntities: false,
      }),
    ).toEqual([]);
    expect(
      await findChanges({
        installedApplications: [],
        inferDeletionFromMissingEntities: true,
      }),
    ).toEqual([
      {
        type: InstalledApplicationChangeType.UNINSTALL,
        universalIdentifier: APP_ID,
        name: expect.any(String),
        currentVersion: LATEST_VERSION,
        targetVersion: null,
        requestedCapabilities: [],
      },
    ]);

    const { errors } = await triggerUninstallApplication({
      input: { universalIdentifier: APP_ID },
      token: accessToken,
      expectToFail: false,
    });

    expect(errors).toBeUndefined();

    await waitForAllJobsToFinish();

    expect(
      await findChanges({
        installedApplications: [],
        inferDeletionFromMissingEntities: true,
      }),
    ).toEqual([]);
  }, 120000);
});
