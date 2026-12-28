import { buildManifestWithRequiredApplications } from 'test/integration/metadata/suites/application/utils/build-manifest-with-required-applications.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { findExportedRequiredApplications } from 'test/integration/metadata/suites/application/utils/find-exported-required-applications.util';
import { findStoredApplicationRequiredApplications } from 'test/integration/metadata/suites/application/utils/find-stored-application-required-applications.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { uninstallApplication } from 'test/integration/metadata/suites/application/utils/uninstall-application.util';
import { type RequiredApplicationManifest } from 'twenty-shared/application';
import {
  type EachTestingContext,
  eachTestingContextFilter,
} from 'twenty-shared/testing';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const DEPENDENCY_APP_ID = 'e7b1c2d4-0001-4000-a000-000000000001';
const DEPENDENCY_ROLE_ID = 'e7b1c2d4-0002-4000-a000-000000000002';
const CONSUMER_APP_ID = 'e7b1c2d4-0003-4000-a000-000000000003';
const CONSUMER_ROLE_ID = 'e7b1c2d4-0004-4000-a000-000000000004';
const VERSIONLESS_APP_ID = 'e7b1c2d4-0005-4000-a000-000000000005';

type TestContext = {
  requiredApplications: RequiredApplicationManifest[] | undefined;
  expectedRequiredApplications: RequiredApplicationManifest[] | undefined;
};

const testCases: EachTestingContext<TestContext>[] = [
  {
    title: 'an installed application at a compatible version',
    context: {
      requiredApplications: [
        { universalIdentifier: DEPENDENCY_APP_ID, versionRange: '^1.0.0' },
      ],
      expectedRequiredApplications: [
        { universalIdentifier: DEPENDENCY_APP_ID, versionRange: '^1.0.0' },
      ],
    },
  },
  {
    title: 'several applications, one of them without a version',
    context: {
      requiredApplications: [
        {
          universalIdentifier: DEPENDENCY_APP_ID,
          versionRange: '>=1.0.0 <2.0.0',
        },
        { universalIdentifier: VERSIONLESS_APP_ID, versionRange: '*' },
      ],
      expectedRequiredApplications: [
        {
          universalIdentifier: DEPENDENCY_APP_ID,
          versionRange: '>=1.0.0 <2.0.0',
        },
        { universalIdentifier: VERSIONLESS_APP_ID, versionRange: '*' },
      ],
    },
  },
  {
    title: 'an uppercase universal identifier',
    context: {
      requiredApplications: [
        {
          universalIdentifier: DEPENDENCY_APP_ID.toUpperCase(),
          versionRange: '*',
        },
      ],
      expectedRequiredApplications: [
        { universalIdentifier: DEPENDENCY_APP_ID, versionRange: '*' },
      ],
    },
  },
  {
    title: 'an empty list',
    context: {
      requiredApplications: [],
      expectedRequiredApplications: undefined,
    },
  },
  {
    title: 'no list',
    context: {
      requiredApplications: undefined,
      expectedRequiredApplications: undefined,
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

describe('Required applications should succeed', () => {
  beforeAll(setupApplications, 120000);

  afterAll(cleanupApplications, 60000);

  it.each(eachTestingContextFilter(testCases))(
    'to sync and export a manifest requiring $title',
    async ({ context }) => {
      // Lets the cases declaring nothing prove that they clear a previous list
      await syncApplication({
        manifest: buildConsumerManifest([
          { universalIdentifier: DEPENDENCY_APP_ID, versionRange: '1.0.0' },
        ]),
        expectToFail: false,
      });

      const { errors } = await syncApplication({
        manifest: buildConsumerManifest(context.requiredApplications),
        expectToFail: false,
      });

      expect(errors).toBeUndefined();
      expect(await findExportedRequiredApplications(CONSUMER_APP_ID)).toEqual(
        context.expectedRequiredApplications,
      );
    },
    60000,
  );

  it('to plan a satisfied requirement without storing it', async () => {
    await syncApplication({
      manifest: buildConsumerManifest(),
      expectToFail: false,
    });

    const { errors } = await syncApplication({
      manifest: buildConsumerManifest([
        { universalIdentifier: DEPENDENCY_APP_ID, versionRange: '^1.0.0' },
      ]),
      dryRun: true,
      expectToFail: false,
    });

    expect(errors).toBeUndefined();
    expect(
      await findStoredApplicationRequiredApplications({
        applicationUniversalIdentifier: CONSUMER_APP_ID,
        workspaceId: SEED_APPLE_WORKSPACE_ID,
      }),
    ).toEqual([]);
  }, 60000);

  it('to uninstall a required application once the application requiring it is uninstalled', async () => {
    await syncApplication({
      manifest: buildConsumerManifest([
        { universalIdentifier: DEPENDENCY_APP_ID, versionRange: '^1.0.0' },
      ]),
      expectToFail: false,
    });

    for (const universalIdentifier of [CONSUMER_APP_ID, DEPENDENCY_APP_ID]) {
      const { errors } = await uninstallApplication({
        universalIdentifier,
        expectToFail: false,
      });

      expect(errors).toBeUndefined();
    }
  }, 60000);
});
