import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { findInstalledApplicationChanges } from 'test/integration/metadata/suites/application/utils/find-installed-application-changes.util';
import { insertCatalogApplicationRegistration } from 'test/integration/metadata/suites/application/utils/insert-catalog-application-registration.util';
import { setupInstalledApplicationsWorkspace } from 'test/integration/metadata/suites/application/utils/setup-installed-applications-workspace.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import {
  INSTALLED_APPLICATION_AUTO_UPGRADE_VERSION,
  TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
} from 'twenty-shared/application';
import {
  type EachTestingContext,
  eachTestingContextFilter,
} from 'twenty-shared/testing';
import { FeatureFlagKey } from 'twenty-shared/types';

import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { TWENTY_CLI_APPLICATION_REGISTRATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-cli-application-registration.constant';

const VERSIONED_APPLICATION = {
  appId: 'e7b1c2d7-0001-4000-a000-000000000001',
  roleId: 'e7b1c2d7-0002-4000-a000-000000000002',
  name: 'Installed Versioned',
};
const VERSIONLESS_APPLICATION = {
  appId: 'e7b1c2d7-0003-4000-a000-000000000003',
  roleId: 'e7b1c2d7-0004-4000-a000-000000000004',
  name: 'Installed Versionless',
};
const UNREGISTERED_APP_ID = 'e7b1c2d7-0005-4000-a000-000000000005';
const OAUTH_ONLY_APP_ID = 'e7b1c2d7-0006-4000-a000-000000000006';
const TARBALL_APP_ID = 'e7b1c2d7-0007-4000-a000-000000000007';
const BUNDLED_APP_ID = 'e7b1c2d7-0008-4000-a000-000000000008';

const REGISTRATIONS = [
  {
    universalIdentifier: OAUTH_ONLY_APP_ID,
    name: 'OAuth Client',
    sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
  },
  {
    universalIdentifier: TARBALL_APP_ID,
    name: 'Private App',
    sourceType: ApplicationRegistrationSourceType.TARBALL,
  },
  {
    universalIdentifier: BUNDLED_APP_ID,
    name: 'Bundled App',
    sourceType: ApplicationRegistrationSourceType.BUNDLED,
  },
];

const testCases: EachTestingContext<{
  installedApplications: { universalIdentifier: string; version?: string }[];
}>[] = [
  {
    title: 'a universal identifier that is not a UUID',
    context: {
      installedApplications: [{ universalIdentifier: 'last-contact' }],
    },
  },
  {
    title: 'an empty version',
    context: {
      installedApplications: [
        { universalIdentifier: TARBALL_APP_ID, version: '' },
      ],
    },
  },
  {
    title: 'a version range',
    context: {
      installedApplications: [
        { universalIdentifier: TARBALL_APP_ID, version: '^1.0.0' },
      ],
    },
  },
  {
    title: 'a version that is a word',
    context: {
      installedApplications: [
        { universalIdentifier: TARBALL_APP_ID, version: 'latest' },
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
    title: 'an application that is not registered on the server',
    context: {
      installedApplications: [{ universalIdentifier: UNREGISTERED_APP_ID }],
    },
  },
  {
    title:
      'auto-upgrade for an application that is not registered on the server',
    context: {
      installedApplications: [
        {
          universalIdentifier: UNREGISTERED_APP_ID,
          version: INSTALLED_APPLICATION_AUTO_UPGRADE_VERSION,
        },
      ],
    },
  },
  {
    title: 'another version of a development application',
    context: {
      installedApplications: [
        { universalIdentifier: VERSIONED_APPLICATION.appId, version: '2.0.0' },
      ],
    },
  },
  {
    title: 'an older version than the installed one',
    context: {
      installedApplications: [
        { universalIdentifier: VERSIONED_APPLICATION.appId, version: '0.9.0' },
      ],
    },
  },
  {
    title: 'an OAuth client',
    context: {
      installedApplications: [{ universalIdentifier: OAUTH_ONLY_APP_ID }],
    },
  },
  {
    title: 'the OAuth client the workspace signed in with',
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
    title: 'a version a private application does not have',
    context: {
      installedApplications: [
        { universalIdentifier: TARBALL_APP_ID, version: '3.0.0' },
      ],
    },
  },
  {
    title: 'a version a bundled application does not have',
    context: {
      installedApplications: [
        { universalIdentifier: BUNDLED_APP_ID, version: '3.0.0' },
      ],
    },
  },
  {
    title: 'several applications that cannot be installed',
    context: {
      installedApplications: [
        { universalIdentifier: UNREGISTERED_APP_ID },
        { universalIdentifier: OAUTH_ONLY_APP_ID },
      ],
    },
  },
];

describe('Find installed application changes should fail', () => {
  let accessToken: string;
  let workspaceId: string;
  let customApplicationUniversalIdentifier: string;
  let cleanup: (() => Promise<void>) | undefined;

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

    for (const registration of REGISTRATIONS) {
      await insertCatalogApplicationRegistration(registration);
    }
  }, 120000);

  afterAll(async () => {
    await cleanup?.();

    for (const { universalIdentifier } of REGISTRATIONS) {
      await cleanupApplicationAndAppRegistration({
        applicationUniversalIdentifier: universalIdentifier,
      });
    }
  }, 60000);

  it.each(eachTestingContextFilter(testCases))(
    'when declaring $title',
    async ({ context }) => {
      const { errors } = await findInstalledApplicationChanges({
        input: {
          universalIdentifier: customApplicationUniversalIdentifier,
          installedApplications: context.installedApplications,
        },
        token: accessToken,
        expectToFail: true,
      });

      expectOneNotInternalServerErrorSnapshot({ errors });
    },
    60000,
  );

  it('when the workspace custom application declares itself', async () => {
    const { errors } = await findInstalledApplicationChanges({
      input: {
        universalIdentifier: customApplicationUniversalIdentifier,
        installedApplications: [
          { universalIdentifier: customApplicationUniversalIdentifier },
        ],
      },
      token: accessToken,
      expectToFail: true,
    });

    expectOneNotInternalServerErrorSnapshot({
      errors,
      normalizeMessage: (message) =>
        message.replace(
          customApplicationUniversalIdentifier,
          '<workspace-custom-application>',
        ),
    });
  }, 60000);

  it('when another application than the workspace custom one declares an installed application', async () => {
    const { errors } = await findInstalledApplicationChanges({
      input: {
        universalIdentifier: VERSIONED_APPLICATION.appId,
        installedApplications: [
          { universalIdentifier: VERSIONLESS_APPLICATION.appId },
        ],
      },
      token: accessToken,
      expectToFail: true,
    });

    expectOneNotInternalServerErrorSnapshot({ errors });
  }, 60000);

  it('when the feature flag is off', async () => {
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_INSTALLED_APPLICATIONS_AS_CODE_ENABLED,
      value: false,
      workspaceId,
      expectToFail: false,
    });

    const { errors } = await findInstalledApplicationChanges({
      input: {
        universalIdentifier: customApplicationUniversalIdentifier,
        installedApplications: [
          { universalIdentifier: VERSIONED_APPLICATION.appId },
        ],
      },
      token: accessToken,
      expectToFail: true,
    });

    expectOneNotInternalServerErrorSnapshot({ errors });
  }, 60000);
});
