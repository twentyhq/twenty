import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { findManyApplications } from 'test/integration/graphql/utils/find-many-applications.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { findWorkspaceCustomApplicationUniversalIdentifier } from 'test/integration/metadata/suites/application/utils/find-workspace-custom-application-universal-identifier.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { getApplicationGrantRoleUniversalIdentifier } from 'twenty-shared/application';
import {
  type EachTestingContext,
  eachTestingContextFilter,
} from 'twenty-shared/testing';
import { isDefined } from 'twenty-shared/utils';

import { getPrincipalBaseAccessRoleUniversalIdentifier } from 'src/engine/permissions/principal-base-access-role/utils/get-principal-base-access-role-universal-identifier.util';

const TEST_APP_ID = 'a1b2c3d4-0030-4000-a000-000000000030';
const TEST_ROLE_ID = 'a1b2c3d4-0030-4000-a000-000000000031';

type ReservedRoleUniversalIdentifierArgs = {
  applicationId: string;
  workspaceCustomApplicationUniversalIdentifier: string;
};

type TestContext = {
  getReservedRoleUniversalIdentifier: (
    args: ReservedRoleUniversalIdentifierArgs,
  ) => string;
};

const FAILING_TEST_CASES: EachTestingContext<TestContext>[] = [
  {
    title: 'at its own base access role identifier',
    context: {
      getReservedRoleUniversalIdentifier: ({ applicationId }) =>
        getPrincipalBaseAccessRoleUniversalIdentifier({
          principal: { type: 'application', applicationId },
        }),
    },
  },
  {
    title: 'at the API keys base access role identifier',
    context: {
      getReservedRoleUniversalIdentifier: () =>
        getPrincipalBaseAccessRoleUniversalIdentifier({
          principal: { type: 'apiKeys' },
        }),
    },
  },
  {
    title: 'at its own grant role identifier',
    context: {
      getReservedRoleUniversalIdentifier: ({
        workspaceCustomApplicationUniversalIdentifier,
      }) =>
        getApplicationGrantRoleUniversalIdentifier({
          grantedApplicationUniversalIdentifier: TEST_APP_ID,
          workspaceCustomApplicationUniversalIdentifier,
        }),
    },
  },
];

describe('Sync application should fail when declaring a role at a reserved identifier', () => {
  let reservedRoleUniversalIdentifierArgs: ReservedRoleUniversalIdentifierArgs;

  beforeAll(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: TEST_APP_ID,
      name: 'Test Reserved Role Identifier App',
      description: 'App for testing reserved role universal identifiers',
      sourcePath: 'test-reserved-role-universal-identifier',
    });

    const { data } = await findManyApplications({ expectToFail: false });
    const applicationId = data.findManyApplications.find(
      ({ universalIdentifier }) => universalIdentifier === TEST_APP_ID,
    )?.id;

    if (!isDefined(applicationId)) {
      throw new Error('The test application was not created');
    }

    reservedRoleUniversalIdentifierArgs = {
      applicationId,
      workspaceCustomApplicationUniversalIdentifier:
        await findWorkspaceCustomApplicationUniversalIdentifier(
          APPLE_JANE_ADMIN_ACCESS_TOKEN,
        ),
    };
  }, 60000);

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: TEST_APP_ID,
    });
  });

  it.each(eachTestingContextFilter(FAILING_TEST_CASES))(
    'should fail when declaring a role $title',
    async ({ context: { getReservedRoleUniversalIdentifier } }) => {
      const manifest = buildBaseManifest({
        appId: TEST_APP_ID,
        roleId: TEST_ROLE_ID,
        overrides: {
          roles: [
            {
              universalIdentifier: TEST_ROLE_ID,
              label: 'App Default Role',
              description: 'Default role for the test app',
            },
            {
              universalIdentifier: getReservedRoleUniversalIdentifier(
                reservedRoleUniversalIdentifierArgs,
              ),
              label: 'Planted Role',
              canBeAssignedToUsers: false,
              canBeAssignedToApiKeys: false,
              description: 'Declared at an identifier the workspace reserves',
            },
          ],
        },
      });

      const { errors } = await syncApplication({
        manifest,
        expectToFail: true,
      });

      expectOneNotInternalServerErrorSnapshot({ errors });
    },
    60000,
  );
});
