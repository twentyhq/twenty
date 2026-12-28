import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { buildManifestWithRequiredApplications } from 'test/integration/metadata/suites/application/utils/build-manifest-with-required-applications.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { findStoredApplicationRequiredApplications } from 'test/integration/metadata/suites/application/utils/find-stored-application-required-applications.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { uninstallApplication } from 'test/integration/metadata/suites/application/utils/uninstall-application.util';
import {
  type EachTestingContext,
  eachTestingContextFilter,
} from 'twenty-shared/testing';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const DEPENDENCY_APP_ID = 'e7b1c2d3-0001-4000-a000-000000000001';
const DEPENDENCY_ROLE_ID = 'e7b1c2d3-0002-4000-a000-000000000002';
const CONSUMER_APP_ID = 'e7b1c2d3-0003-4000-a000-000000000003';
const CONSUMER_ROLE_ID = 'e7b1c2d3-0004-4000-a000-000000000004';
const VERSIONLESS_APP_ID = 'e7b1c2d3-0005-4000-a000-000000000005';
const NOT_INSTALLED_APP_ID = 'e7b1c2d3-0006-4000-a000-000000000006';

const BASELINE_REQUIRED_APPLICATIONS = [
  { universalIdentifier: DEPENDENCY_APP_ID, versionRange: '^1.0.0' },
];

const testCases: EachTestingContext<{ requiredApplications: unknown }>[] = [
  {
    title: 'a list that is not an array',
    context: { requiredApplications: 'not-a-list' },
  },
  { title: 'a null entry', context: { requiredApplications: [null] } },
  {
    title: 'a string entry',
    context: { requiredApplications: [DEPENDENCY_APP_ID] },
  },
  {
    title: 'a missing universal identifier',
    context: { requiredApplications: [{ versionRange: '*' }] },
  },
  {
    title: 'a universal identifier that is not a UUID',
    context: {
      requiredApplications: [
        { universalIdentifier: 'last-contact', versionRange: '*' },
      ],
    },
  },
  {
    title: 'a missing version range',
    context: {
      requiredApplications: [{ universalIdentifier: DEPENDENCY_APP_ID }],
    },
  },
  {
    title: 'an empty version range',
    context: {
      requiredApplications: [
        { universalIdentifier: DEPENDENCY_APP_ID, versionRange: '' },
      ],
    },
  },
  {
    title: 'a version range that is not semver',
    context: {
      requiredApplications: [
        { universalIdentifier: DEPENDENCY_APP_ID, versionRange: 'latest' },
      ],
    },
  },
  {
    title: 'the application itself',
    context: {
      requiredApplications: [
        { universalIdentifier: CONSUMER_APP_ID, versionRange: '*' },
      ],
    },
  },
  {
    title: 'the same application twice',
    context: {
      requiredApplications: [
        { universalIdentifier: DEPENDENCY_APP_ID, versionRange: '^1.0.0' },
        { universalIdentifier: DEPENDENCY_APP_ID, versionRange: '*' },
      ],
    },
  },
  {
    title: 'the same application twice with a different case',
    context: {
      requiredApplications: [
        { universalIdentifier: DEPENDENCY_APP_ID, versionRange: '*' },
        {
          universalIdentifier: DEPENDENCY_APP_ID.toUpperCase(),
          versionRange: '*',
        },
      ],
    },
  },
  {
    title: 'an application that is not installed',
    context: {
      requiredApplications: [
        { universalIdentifier: NOT_INSTALLED_APP_ID, versionRange: '*' },
      ],
    },
  },
  {
    title: 'an installed application at an incompatible version',
    context: {
      requiredApplications: [
        { universalIdentifier: DEPENDENCY_APP_ID, versionRange: '^2.0.0' },
      ],
    },
  },
  {
    title: 'a version of an installed application that has none',
    context: {
      requiredApplications: [
        { universalIdentifier: VERSIONLESS_APP_ID, versionRange: '^1.0.0' },
      ],
    },
  },
  {
    title: 'several unsatisfied applications',
    context: {
      requiredApplications: [
        { universalIdentifier: DEPENDENCY_APP_ID, versionRange: '^2.0.0' },
        { universalIdentifier: NOT_INSTALLED_APP_ID, versionRange: '*' },
      ],
    },
  },
];

const cleanupApplications = async () => {
  for (const applicationUniversalIdentifier of [
    CONSUMER_APP_ID,
    DEPENDENCY_APP_ID,
    VERSIONLESS_APP_ID,
  ]) {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier,
    });
  }
};

const buildConsumerManifest = (requiredApplications?: unknown) =>
  buildManifestWithRequiredApplications({
    appId: CONSUMER_APP_ID,
    roleId: CONSUMER_ROLE_ID,
    displayName: 'Required Applications Consumer',
    requiredApplications,
  });

const setupApplications = async () => {
  await cleanupApplications();

  for (const [applicationUniversalIdentifier, name] of [
    [DEPENDENCY_APP_ID, 'Required Applications Dependency'],
    [CONSUMER_APP_ID, 'Required Applications Consumer'],
    [VERSIONLESS_APP_ID, 'Required Applications Versionless'],
  ]) {
    await setupApplicationForSync({
      applicationUniversalIdentifier,
      name,
      description: 'App for testing required applications',
      sourcePath: applicationUniversalIdentifier,
    });
  }

  // The versionless application is never synced: only a sync sets the version
  await syncApplication({
    manifest: buildManifestWithRequiredApplications({
      appId: DEPENDENCY_APP_ID,
      roleId: DEPENDENCY_ROLE_ID,
      displayName: 'Required Applications Dependency',
    }),
    expectToFail: false,
  });
};

describe('Required applications should fail', () => {
  beforeAll(async () => {
    await setupApplications();
    await syncApplication({
      manifest: buildConsumerManifest(BASELINE_REQUIRED_APPLICATIONS),
      expectToFail: false,
    });
  }, 120000);

  afterAll(cleanupApplications, 60000);

  afterEach(async () => {
    expect(
      await findStoredApplicationRequiredApplications({
        applicationUniversalIdentifier: CONSUMER_APP_ID,
        workspaceId: SEED_APPLE_WORKSPACE_ID,
      }),
    ).toEqual(BASELINE_REQUIRED_APPLICATIONS);
  });

  it.each(eachTestingContextFilter(testCases))(
    'to sync a manifest requiring $title',
    async ({ context }) => {
      const { errors } = await syncApplication({
        manifest: buildConsumerManifest(context.requiredApplications),
        expectToFail: true,
      });

      expectOneNotInternalServerErrorSnapshot({ errors });
    },
    60000,
  );

  it('to plan a manifest requiring an application that is not installed', async () => {
    const { errors } = await syncApplication({
      manifest: buildConsumerManifest([
        { universalIdentifier: NOT_INSTALLED_APP_ID, versionRange: '*' },
      ]),
      dryRun: true,
      expectToFail: true,
    });

    expectOneNotInternalServerErrorSnapshot({ errors });
  }, 60000);

  it('to uninstall an application that another installed application requires', async () => {
    const { errors } = await uninstallApplication({
      universalIdentifier: DEPENDENCY_APP_ID,
      expectToFail: true,
    });

    expectOneNotInternalServerErrorSnapshot({ errors });
  }, 60000);
});
