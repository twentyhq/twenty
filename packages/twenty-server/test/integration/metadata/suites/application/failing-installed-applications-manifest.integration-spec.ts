import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { setupInstalledApplicationsWorkspace } from 'test/integration/metadata/suites/application/utils/setup-installed-applications-workspace.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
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
  appId: 'e7b1c2d3-0001-4000-a000-000000000001',
  roleId: 'e7b1c2d3-0002-4000-a000-000000000002',
  name: 'Installed Versioned',
};
const VERSIONLESS_APPLICATION = {
  appId: 'e7b1c2d3-0003-4000-a000-000000000003',
  roleId: 'e7b1c2d3-0004-4000-a000-000000000004',
  name: 'Installed Versionless',
};
const NOT_INSTALLED_APP_ID = 'e7b1c2d3-0005-4000-a000-000000000005';

const testCases: EachTestingContext<{ installedApplications: unknown }>[] = [
  {
    title: 'a list that is not an array',
    context: { installedApplications: 'not-a-list' },
  },
  { title: 'a null entry', context: { installedApplications: [null] } },
  {
    title: 'a string entry',
    context: { installedApplications: [VERSIONED_APPLICATION.appId] },
  },
  {
    title: 'a missing universal identifier',
    context: { installedApplications: [{ version: '1.0.0' }] },
  },
  {
    title: 'a universal identifier that is not a UUID',
    context: {
      installedApplications: [{ universalIdentifier: 'last-contact' }],
    },
  },
  {
    title: 'a universal identifier that cannot be converted to a string',
    context: {
      installedApplications: [{ universalIdentifier: { toString: 1 } }],
    },
  },
  {
    title: 'an empty version',
    context: {
      installedApplications: [
        { universalIdentifier: VERSIONED_APPLICATION.appId, version: '' },
      ],
    },
  },
  {
    title: 'a version range',
    context: {
      installedApplications: [
        { universalIdentifier: VERSIONED_APPLICATION.appId, version: '^1.0.0' },
      ],
    },
  },
  {
    title: 'a numeric version',
    context: {
      installedApplications: [
        { universalIdentifier: VERSIONED_APPLICATION.appId, version: 1 },
      ],
    },
  },
  {
    title: 'the standard application',
    context: {
      installedApplications: [
        {
          universalIdentifier: TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        },
      ],
    },
  },
  {
    title: 'the same application twice',
    context: {
      installedApplications: [
        { universalIdentifier: VERSIONED_APPLICATION.appId, version: '1.0.0' },
        { universalIdentifier: VERSIONED_APPLICATION.appId },
      ],
    },
  },
  {
    title: 'the same application twice with a different case',
    context: {
      installedApplications: [
        { universalIdentifier: VERSIONED_APPLICATION.appId },
        { universalIdentifier: VERSIONED_APPLICATION.appId.toUpperCase() },
      ],
    },
  },
  {
    title: 'an application that is not installed',
    context: {
      installedApplications: [
        { universalIdentifier: NOT_INSTALLED_APP_ID, version: '1.0.0' },
      ],
    },
  },
  {
    title: 'another version than the installed one',
    context: {
      installedApplications: [
        { universalIdentifier: VERSIONED_APPLICATION.appId, version: '2.0.0' },
      ],
    },
  },
  {
    title: 'a version of an installed application that has none',
    context: {
      installedApplications: [
        {
          universalIdentifier: VERSIONLESS_APPLICATION.appId,
          version: '1.0.0',
        },
      ],
    },
  },
  {
    title: 'an OAuth client',
    context: {
      installedApplications: [
        {
          universalIdentifier:
            TWENTY_CLI_APPLICATION_REGISTRATION.universalIdentifier,
        },
      ],
    },
  },
  {
    title: 'several mismatches',
    context: {
      installedApplications: [
        { universalIdentifier: VERSIONED_APPLICATION.appId, version: '2.0.0' },
        { universalIdentifier: NOT_INSTALLED_APP_ID },
      ],
    },
  },
];

describe('Installed applications manifest should fail', () => {
  let accessToken: string;
  let workspaceId: string;
  let customApplicationManifest: Manifest;
  let cleanup: (() => Promise<void>) | undefined;

  const syncCustomApplication = ({
    installedApplications,
    dryRun,
  }: {
    installedApplications: unknown;
    dryRun?: boolean;
  }) =>
    syncApplication({
      manifest: {
        ...customApplicationManifest,
        // Crafted manifests skip the SDK's types and validation
        installedApplications:
          installedApplications as InstalledApplicationManifest[],
      },
      dryRun,
      token: accessToken,
      expectToFail: true,
    });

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
    'to sync the workspace custom application declaring $title',
    async ({ context }) => {
      const { errors } = await syncCustomApplication(context);

      expectOneNotInternalServerErrorSnapshot({ errors });
    },
    60000,
  );

  it('to sync the workspace custom application declaring itself', async () => {
    const { errors } = await syncCustomApplication({
      installedApplications: [
        {
          universalIdentifier:
            customApplicationManifest.application.universalIdentifier,
        },
      ],
    });

    expectOneNotInternalServerErrorSnapshot({
      errors,
      normalizeMessage: (message) =>
        message.replace(
          customApplicationManifest.application.universalIdentifier,
          '<workspace-custom-application>',
        ),
    });
  }, 60000);

  it('to plan the workspace custom application declaring an application that is not installed', async () => {
    const { errors } = await syncCustomApplication({
      installedApplications: [{ universalIdentifier: NOT_INSTALLED_APP_ID }],
      dryRun: true,
    });

    expectOneNotInternalServerErrorSnapshot({ errors });
  }, 60000);

  it('to sync another application declaring an installed application', async () => {
    const { errors } = await syncApplication({
      manifest: buildBaseManifest({
        appId: VERSIONED_APPLICATION.appId,
        roleId: VERSIONED_APPLICATION.roleId,
        overrides: {
          installedApplications: [
            { universalIdentifier: VERSIONLESS_APPLICATION.appId },
          ],
        },
      }),
      token: accessToken,
      expectToFail: true,
    });

    expectOneNotInternalServerErrorSnapshot({ errors });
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

    it('to sync the workspace custom application declaring an installed application', async () => {
      const { errors } = await syncCustomApplication({
        installedApplications: [
          { universalIdentifier: VERSIONED_APPLICATION.appId },
        ],
      });

      expectOneNotInternalServerErrorSnapshot({ errors });
    }, 60000);
  });
});
