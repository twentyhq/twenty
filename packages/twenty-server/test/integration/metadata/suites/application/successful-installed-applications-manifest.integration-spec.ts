import { exportApplication } from 'test/integration/metadata/suites/application/utils/export-application.util';
import { setupInstalledApplicationsWorkspace } from 'test/integration/metadata/suites/application/utils/setup-installed-applications-workspace.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { uninstallApplication } from 'test/integration/metadata/suites/application/utils/uninstall-application.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import {
  type InstalledApplicationManifest,
  type Manifest,
  TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
} from 'twenty-shared/application';
import {
  type EachTestingContext,
  eachTestingContextFilter,
} from 'twenty-shared/testing';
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

const testCases: EachTestingContext<{
  installedApplications: InstalledApplicationManifest[] | undefined;
}>[] = [
  {
    title: 'an application at its installed version',
    context: {
      installedApplications: [
        { universalIdentifier: VERSIONED_APPLICATION.appId, version: '1.0.0' },
      ],
    },
  },
  {
    title: 'applications without a version',
    context: {
      installedApplications: [
        { universalIdentifier: VERSIONED_APPLICATION.appId },
        { universalIdentifier: VERSIONLESS_APPLICATION.appId },
      ],
    },
  },
  {
    title: 'an application under another name',
    context: {
      installedApplications: [
        {
          universalIdentifier: VERSIONED_APPLICATION.appId,
          name: 'Renamed locally',
        },
      ],
    },
  },
  {
    title: 'an uppercase universal identifier',
    context: {
      installedApplications: [
        { universalIdentifier: VERSIONED_APPLICATION.appId.toUpperCase() },
      ],
    },
  },
  { title: 'an empty list', context: { installedApplications: [] } },
  { title: 'no list', context: { installedApplications: undefined } },
];

describe('Installed applications manifest should succeed', () => {
  let accessToken: string;
  let workspaceId: string;
  let customApplicationManifest: Manifest;
  let cleanup: (() => Promise<void>) | undefined;

  const exportInstalledApplications = async (universalIdentifier: string) => {
    const { data, errors } = await exportApplication({
      universalIdentifier,
      token: accessToken,
      expectToFail: false,
    });

    expect(errors).toBeUndefined();

    return data.exportApplication.manifest.installedApplications;
  };

  beforeAll(async () => {
    const setup = await setupInstalledApplicationsWorkspace({
      versionedApplication: VERSIONED_APPLICATION,
      versionlessApplication: VERSIONLESS_APPLICATION,
    });

    cleanup = setup.cleanup;
    accessToken = setup.workspace.accessToken;
    workspaceId = setup.workspace.workspaceId;
    customApplicationManifest = setup.workspace.manifest;
  }, 120000);

  afterAll(async () => {
    await cleanup?.();
  }, 60000);

  it.each(eachTestingContextFilter(testCases))(
    'to plan and sync the workspace custom application declaring $title',
    async ({ context }) => {
      for (const dryRun of [true, false]) {
        const { errors } = await syncApplication({
          manifest: {
            ...customApplicationManifest,
            installedApplications: context.installedApplications,
          },
          dryRun,
          token: accessToken,
          expectToFail: false,
        });

        expect(errors).toBeUndefined();
      }
    },
    60000,
  );

  it('to leave undeclared applications installed and list them in the export', async () => {
    const customApplicationUniversalIdentifier =
      customApplicationManifest.application.universalIdentifier;
    const { errors } = await syncApplication({
      manifest: { ...customApplicationManifest, installedApplications: [] },
      token: accessToken,
      expectToFail: false,
    });

    expect(errors).toBeUndefined();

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

  it('to plan and sync the exported list unchanged', async () => {
    const installedApplications = await exportInstalledApplications(
      customApplicationManifest.application.universalIdentifier,
    );

    expect(installedApplications).not.toHaveLength(0);

    for (const dryRun of [true, false]) {
      const { errors } = await syncApplication({
        manifest: { ...customApplicationManifest, installedApplications },
        dryRun,
        token: accessToken,
        expectToFail: false,
      });

      expect(errors).toBeUndefined();
    }
  }, 60000);

  it('to leave installed applications out of the export of another application', async () => {
    expect(
      await exportInstalledApplications(VERSIONED_APPLICATION.appId),
    ).toBeUndefined();
  }, 60000);

  it('to drop an uninstalled application from the export', async () => {
    const { errors } = await uninstallApplication({
      universalIdentifier: VERSIONED_APPLICATION.appId,
      token: accessToken,
      expectToFail: false,
    });

    expect(errors).toBeUndefined();

    const installedApplications = await exportInstalledApplications(
      customApplicationManifest.application.universalIdentifier,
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
        await exportInstalledApplications(
          customApplicationManifest.application.universalIdentifier,
        ),
      ).toBeUndefined();
    }, 60000);

    it('to sync the empty list the CLI always sends', async () => {
      const { errors } = await syncApplication({
        manifest: { ...customApplicationManifest, installedApplications: [] },
        token: accessToken,
        expectToFail: false,
      });

      expect(errors).toBeUndefined();
    }, 60000);
  });
});
