import { buildManifestWithRequiredApplications } from 'test/integration/metadata/suites/application/utils/build-manifest-with-required-applications.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { findExportedRequiredApplications } from 'test/integration/metadata/suites/application/utils/find-exported-required-applications.util';
import { findWorkspaceCustomApplicationUniversalIdentifier } from 'test/integration/metadata/suites/application/utils/find-workspace-custom-application-universal-identifier.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { uninstallApplication } from 'test/integration/metadata/suites/application/utils/uninstall-application.util';
import {
  type RequiredApplicationManifest,
  TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
} from 'twenty-shared/application';
import {
  type EachTestingContext,
  eachTestingContextFilter,
} from 'twenty-shared/testing';

const DEPENDENCY_APP_ID = 'e7b1c2d4-0001-4000-a000-000000000001';
const DEPENDENCY_ROLE_ID = 'e7b1c2d4-0002-4000-a000-000000000002';
const CONSUMER_APP_ID = 'e7b1c2d4-0003-4000-a000-000000000003';
const CONSUMER_ROLE_ID = 'e7b1c2d4-0004-4000-a000-000000000004';
const VERSIONLESS_APP_ID = 'e7b1c2d4-0005-4000-a000-000000000005';

type TestContext = {
  requiredApplications: RequiredApplicationManifest[] | undefined;
};

const testCases: EachTestingContext<TestContext>[] = [
  {
    title: 'an installed application at a compatible version',
    context: {
      requiredApplications: [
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
    },
  },
  { title: 'an empty list', context: { requiredApplications: [] } },
  { title: 'no list', context: { requiredApplications: undefined } },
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
    'to plan and sync a manifest requiring $title',
    async ({ context }) => {
      for (const dryRun of [true, false]) {
        const { errors } = await syncApplication({
          manifest: buildConsumerManifest(context.requiredApplications),
          dryRun,
          expectToFail: false,
        });

        expect(errors).toBeUndefined();
      }
    },
    60000,
  );

  it('to leave the list out of the export of another application', async () => {
    expect(
      await findExportedRequiredApplications(CONSUMER_APP_ID),
    ).toBeUndefined();
  }, 60000);

  it('to export the installed applications as required by the workspace custom application', async () => {
    const customApplicationUniversalIdentifier =
      await findWorkspaceCustomApplicationUniversalIdentifier(
        APPLE_JANE_ADMIN_ACCESS_TOKEN,
      );

    const requiredApplications = await findExportedRequiredApplications(
      customApplicationUniversalIdentifier,
    );

    expect(requiredApplications).toEqual(
      expect.arrayContaining([
        { universalIdentifier: DEPENDENCY_APP_ID, versionRange: '^1.0.0' },
        { universalIdentifier: VERSIONLESS_APP_ID, versionRange: '*' },
      ]),
    );

    const requiredUniversalIdentifiers = requiredApplications?.map(
      ({ universalIdentifier }) => universalIdentifier,
    );

    expect(requiredUniversalIdentifiers).not.toContain(
      customApplicationUniversalIdentifier,
    );
    expect(requiredUniversalIdentifiers).not.toContain(
      TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
    );

    await uninstallApplication({
      universalIdentifier: DEPENDENCY_APP_ID,
      expectToFail: false,
    });

    expect(
      (
        await findExportedRequiredApplications(
          customApplicationUniversalIdentifier,
        )
      )?.map(({ universalIdentifier }) => universalIdentifier),
    ).not.toContain(DEPENDENCY_APP_ID);
  }, 60000);
});
