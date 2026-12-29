import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { createAppTarball } from 'test/integration/metadata/suites/application/utils/create-app-tarball.util';
import { installApplication } from 'test/integration/metadata/suites/application/utils/install-application.util';
import { uploadAppTarball } from 'test/integration/metadata/suites/application/utils/upload-app-tarball.util';
import { type Manifest } from 'twenty-shared/application';

const APPLICATION_ID = 'e7b1c2d5-0001-4000-a000-000000000001';
const ROLE_ID = 'e7b1c2d5-0002-4000-a000-000000000002';
const DECLARED_APPLICATION_ID = 'e7b1c2d5-0003-4000-a000-000000000003';

// Installs retry the cache lock with real delays, so fake timers would hang
jest.setTimeout(120000);

const uploadPackage = async ({
  version,
  manifest,
}: {
  version: string;
  manifest: Manifest;
}) => {
  const { errors } = await uploadAppTarball({
    tarballBuffer: await createAppTarball({
      'manifest.json': JSON.stringify(manifest),
      'package.json': JSON.stringify({
        name: 'test-declaring-installed-applications',
        version,
      }),
    }),
    universalIdentifier: APPLICATION_ID,
  });

  expect(errors).toBeUndefined();
};

const findApplicationRow = async () => {
  const [application] = await globalThis.testDataSource.query(
    `SELECT version, logo FROM core."application" WHERE "universalIdentifier" = $1`,
    [APPLICATION_ID],
  );

  return application;
};

describe('Install application declaring installed applications should fail', () => {
  const manifest = buildBaseManifest({
    appId: APPLICATION_ID,
    roleId: ROLE_ID,
  });

  beforeAll(async () => {
    jest.useRealTimers();

    await uploadPackage({ version: '1.0.0', manifest });
    await installApplication({
      input: { universalIdentifier: APPLICATION_ID },
      expectToFail: false,
    });
  });

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APPLICATION_ID,
    });

    jest.useFakeTimers();
  });

  it('and leave the installed version untouched', async () => {
    const applicationBefore = await findApplicationRow();

    expect(applicationBefore).toEqual({ version: '1.0.0', logo: null });

    // The install saves the logo right after writing the files, so an
    // unchanged logo shows the refusal came first
    await uploadPackage({
      version: '1.1.0',
      manifest: {
        ...manifest,
        application: {
          ...manifest.application,
          logo: 'https://example.com/logo.png',
        },
        installedApplications: [
          { universalIdentifier: DECLARED_APPLICATION_ID },
        ],
      },
    });

    const { errors } = await installApplication({
      input: { universalIdentifier: APPLICATION_ID },
      expectToFail: true,
    });

    expectOneNotInternalServerErrorSnapshot({ errors });
    expect(await findApplicationRow()).toEqual(applicationBefore);
  });
});
