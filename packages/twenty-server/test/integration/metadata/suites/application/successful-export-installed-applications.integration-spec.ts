import { exportApplication } from 'test/integration/metadata/suites/application/utils/export-application.util';
import { findInstalledApplicationChanges } from 'test/integration/metadata/suites/application/utils/find-installed-application-changes.util';
import { setApplicationAutoUpgrade } from 'test/integration/metadata/suites/application/utils/set-application-auto-upgrade.util';
import { setupInstalledApplicationsWorkspace } from 'test/integration/metadata/suites/application/utils/setup-installed-applications-workspace.util';
import { uninstallApplication } from 'test/integration/metadata/suites/application/utils/uninstall-application.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import {
  INSTALLED_APPLICATION_AUTO_UPGRADE_VERSION,
  TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
} from 'twenty-shared/application';
import { FeatureFlagKey } from 'twenty-shared/types';

import { TWENTY_CLI_APPLICATION_REGISTRATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-cli-application-registration.constant';

const VERSIONED_APPLICATION = {
  appId: 'e7b1c2d4-0001-4000-a000-000000000001',
  roleId: 'e7b1c2d4-0002-4000-a000-000000000002',
  name: 'Installed Versioned',
};
const VERSIONLESS_APPLICATION = {
  appId: 'e7b1c2d4-0003-4000-a000-000000000003',
  roleId: 'e7b1c2d4-0004-4000-a000-000000000004',
  name: 'Installed Versionless',
};
describe('Installed applications export should succeed', () => {
  let accessToken: string;
  let workspaceId: string;
  let customApplicationUniversalIdentifier: string;
  let cleanup: (() => Promise<void>) | undefined;

  const exportInstalledApplications = async (universalIdentifier: string) => {
    const { data, errors } = await exportApplication({
      universalIdentifier,
      token: accessToken,
      expectToFail: false,
    });

    expect(errors).toBeUndefined();

    expect(data.exportApplication.manifest).not.toHaveProperty(
      'installedApplications',
    );

    return data.exportApplication.installedApplications;
  };

  const expectExportedListToMatchWorkspace = async () => {
    const installedApplications = await exportInstalledApplications(
      customApplicationUniversalIdentifier,
    );

    const { data, errors } = await findInstalledApplicationChanges({
      input: {
        universalIdentifier: customApplicationUniversalIdentifier,
        installedApplications: (installedApplications ?? []).map(
          ({ universalIdentifier, version }) => ({
            universalIdentifier,
            version: version ?? undefined,
          }),
        ),
        inferDeletionFromMissingEntities: true,
      },
      token: accessToken,
      expectToFail: false,
    });

    expect(errors).toBeUndefined();
    expect(data.findInstalledApplicationChanges).toEqual([]);

    return installedApplications;
  };

  beforeAll(async () => {
    const setup = await setupInstalledApplicationsWorkspace({
      versionedApplication: VERSIONED_APPLICATION,
      versionlessApplication: VERSIONLESS_APPLICATION,
    });

    cleanup = setup.cleanup;
    accessToken = setup.workspace.accessToken;
    workspaceId = setup.workspace.workspaceId;
    customApplicationUniversalIdentifier =
      setup.workspace.manifest.application.universalIdentifier;
  }, 120000);

  afterAll(async () => {
    await cleanup?.();
  }, 60000);

  it('to list the installed applications next to the manifest', async () => {
    const installedApplications = await exportInstalledApplications(
      customApplicationUniversalIdentifier,
    );

    expect(installedApplications).toEqual(
      expect.arrayContaining([
        {
          universalIdentifier: VERSIONED_APPLICATION.appId,
          name: VERSIONED_APPLICATION.name,
          version: '1.0.0',
        },
        {
          universalIdentifier: VERSIONLESS_APPLICATION.appId,
          name: VERSIONLESS_APPLICATION.name,
          version: null,
        },
      ]),
    );

    const universalIdentifiers = installedApplications?.map(
      ({ universalIdentifier }) => universalIdentifier,
    );

    expect(universalIdentifiers).not.toContain(
      customApplicationUniversalIdentifier,
    );
    expect(universalIdentifiers).not.toContain(
      TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
    );
    expect(universalIdentifiers).not.toContain(
      TWENTY_CLI_APPLICATION_REGISTRATION.universalIdentifier,
    );
  }, 60000);

  it('to list applications that already match the workspace', async () => {
    expect(await expectExportedListToMatchWorkspace()).not.toHaveLength(0);
  }, 60000);

  it('to list an application with auto-upgrade on', async () => {
    const setAutoUpgrade = (autoUpgrade: boolean) =>
      setApplicationAutoUpgrade({
        universalIdentifier: VERSIONED_APPLICATION.appId,
        workspaceId,
        autoUpgrade,
        token: accessToken,
      });

    await setAutoUpgrade(true);

    expect(await expectExportedListToMatchWorkspace()).toContainEqual({
      universalIdentifier: VERSIONED_APPLICATION.appId,
      name: VERSIONED_APPLICATION.name,
      version: INSTALLED_APPLICATION_AUTO_UPGRADE_VERSION,
    });

    await setAutoUpgrade(false);
  }, 60000);

  it('to leave installed applications out of the export of another application', async () => {
    expect(
      await exportInstalledApplications(VERSIONED_APPLICATION.appId),
    ).toBeNull();
  }, 60000);

  it('to drop an uninstalled application from the export', async () => {
    const { errors } = await uninstallApplication({
      universalIdentifier: VERSIONED_APPLICATION.appId,
      token: accessToken,
      expectToFail: false,
    });

    expect(errors).toBeUndefined();

    const installedApplications = await exportInstalledApplications(
      customApplicationUniversalIdentifier,
    );

    expect(
      installedApplications?.map(
        ({ universalIdentifier }) => universalIdentifier,
      ),
    ).not.toContain(VERSIONED_APPLICATION.appId);
  }, 60000);

  describe('when the feature flag is off', () => {
    beforeAll(async () => {
      await updateFeatureFlag({
        featureFlag: FeatureFlagKey.IS_INSTALLED_APPLICATIONS_AS_CODE_ENABLED,
        value: false,
        workspaceId,
        expectToFail: false,
      });
    });

    it('to leave installed applications out of the export', async () => {
      expect(
        await exportInstalledApplications(customApplicationUniversalIdentifier),
      ).toBeNull();
    }, 60000);
  });
});
