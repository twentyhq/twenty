import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { createAppTarball } from 'test/integration/metadata/suites/application/utils/create-app-tarball.util';
import { installApplication } from 'test/integration/metadata/suites/application/utils/install-application.util';
import { uploadAppTarball } from 'test/integration/metadata/suites/application/utils/upload-app-tarball.util';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const APP_UNIVERSAL_IDENTIFIER = '20202020-6b0e-4b1e-9d3a-000000033711';
const ROLE_UNIVERSAL_IDENTIFIER = '20202020-6b0e-4b1e-9d3a-000000033712';

jest.setTimeout(120000);

// IN_PROGRESS keeps the deferred operation runner from claiming the seeded row.
const seedInProgressLogicFunctionResourceDeletion = () =>
  globalThis.testDataSource.query(
    `INSERT INTO core."deferredWorkspaceOperation"
       ("workspaceId", "applicationUniversalIdentifier", "name", "payload", "position", "status", "startedAt")
     VALUES ($1, $2, 'delete_logicFunctionResources', '{}'::jsonb, 0, 'IN_PROGRESS', now())`,
    [SEED_APPLE_WORKSPACE_ID, APP_UNIVERSAL_IDENTIFIER],
  );

const deleteSeededLogicFunctionResourceDeletions = () =>
  globalThis.testDataSource.query(
    `DELETE FROM core."deferredWorkspaceOperation" WHERE "applicationUniversalIdentifier" = $1`,
    [APP_UNIVERSAL_IDENTIFIER],
  );

const findApplicationState = async (): Promise<string | null> => {
  const [application] = await globalThis.testDataSource.query(
    `SELECT state FROM core."application" WHERE "universalIdentifier" = $1`,
    [APP_UNIVERSAL_IDENTIFIER],
  );

  return application?.state ?? null;
};

describe('Install application while a logic function resource deletion is pending', () => {
  beforeAll(async () => {
    jest.useRealTimers();

    await uploadAppTarball({
      tarballBuffer: await createAppTarball({
        'manifest.json': JSON.stringify(
          buildBaseManifest({
            appId: APP_UNIVERSAL_IDENTIFIER,
            roleId: ROLE_UNIVERSAL_IDENTIFIER,
          }),
        ),
        'package.json': JSON.stringify({
          name: 'test-pending-logic-function-resource-deletion',
          version: '1.0.0',
        }),
      }),
      universalIdentifier: APP_UNIVERSAL_IDENTIFIER,
    });
  });

  afterAll(async () => {
    await deleteSeededLogicFunctionResourceDeletions();
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APP_UNIVERSAL_IDENTIFIER,
    });

    jest.useFakeTimers();
  });

  it('refuses to install until the deletion is done', async () => {
    await seedInProgressLogicFunctionResourceDeletion();

    const { errors } = await installApplication({
      input: { universalIdentifier: APP_UNIVERSAL_IDENTIFIER },
      expectToFail: true,
    });

    expectOneNotInternalServerErrorSnapshot({ errors });
    expect(await findApplicationState()).not.toBe('INSTALLED');

    await deleteSeededLogicFunctionResourceDeletions();

    await installApplication({
      input: { universalIdentifier: APP_UNIVERSAL_IDENTIFIER },
    });

    expect(await findApplicationState()).toBe('INSTALLED');
  });
});
