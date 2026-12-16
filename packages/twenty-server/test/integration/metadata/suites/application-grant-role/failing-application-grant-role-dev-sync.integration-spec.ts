import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { createUpsertObjectPermissionsOperation } from 'test/integration/graphql/utils/upsert-object-permission-operation-factory.util';
import {
  findApplicationGrantRole,
  findApplicationIdByUniversalIdentifier,
} from 'test/integration/metadata/suites/application-grant-role/utils/find-application-grant-role.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { updateOneRole } from 'test/integration/metadata/suites/role/utils/update-one-role.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  type EachTestingContext,
  eachTestingContextFilter,
} from 'twenty-shared/testing';
import { v4 as uuidv4 } from 'uuid';

import { type BaseGraphQLError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

jest.setTimeout(240000);

const APPLICATION_UNIVERSAL_IDENTIFIER = uuidv4();
const ROLE_UNIVERSAL_IDENTIFIER = uuidv4();

type TestSetup = {
  grantRoleId: string;
};

type TestContext = {
  attempt: (setup: TestSetup) => Promise<{ errors: BaseGraphQLError[] }>;
};

const testCases: EachTestingContext<TestContext>[] = [
  {
    title: 'updating the grant role',
    context: {
      attempt: ({ grantRoleId }) =>
        updateOneRole({
          input: {
            idToUpdate: grantRoleId,
            updatePayload: { canDestroyAllObjectRecords: true },
          },
          expectToFail: true,
        }),
    },
  },
  {
    title: 'changing the grant object permissions',
    context: {
      attempt: async ({ grantRoleId }) => {
        const [{ objectMetadataId }] = await globalThis.testDataSource.query(
          `SELECT "objectMetadataId" FROM core."objectPermission" WHERE "roleId" = $1`,
          [grantRoleId],
        );

        const response = await makeMetadataApiRequest(
          createUpsertObjectPermissionsOperation(grantRoleId, [
            { objectMetadataId, canDestroyObjectRecords: true },
          ]),
        );

        return { errors: response.body.errors };
      },
    },
  },
  {
    title: 'deleting the grant role',
    context: {
      attempt: ({ grantRoleId }) =>
        deleteOneRole({
          input: { idToDelete: grantRoleId },
          expectToFail: true,
        }),
    },
  },
  {
    title: 'assigning the grant role to a workspace member',
    context: {
      attempt: ({ grantRoleId }) =>
        updateWorkspaceMemberRole({
          input: {
            workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
            roleId: grantRoleId,
          },
          expectToFail: true,
        }),
    },
  },
];

describe('Changing an application grant role through the regular role APIs should fail', () => {
  let setup: TestSetup;

  beforeAll(async () => {
    jest.useRealTimers();

    await setupApplicationForSync({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      name: 'Grant Dev Sync Refusals',
      description: 'App for testing refusals on application grants',
      sourcePath: 'test-application-grant-dev-sync-refusals',
    });

    const { errors } = await syncApplication({
      manifest: buildBaseManifest({
        appId: APPLICATION_UNIVERSAL_IDENTIFIER,
        roleId: ROLE_UNIVERSAL_IDENTIFIER,
        overrides: {
          roles: [
            {
              universalIdentifier: ROLE_UNIVERSAL_IDENTIFIER,
              label: 'Grant refusals requested role',
              canBeAssignedToUsers: false,
              canBeAssignedToApiKeys: false,
              recordsPermissions: {
                objects: [
                  {
                    objectUniversalIdentifier:
                      STANDARD_OBJECTS.person.universalIdentifier,
                    canReadAllRecords: true,
                  },
                ],
              },
            },
          ],
        },
      }),
      expectToFail: false,
    });

    expect(errors).toBeUndefined();

    const applicationId = await findApplicationIdByUniversalIdentifier({
      universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    });

    const grant = await findApplicationGrantRole({
      applicationId: applicationId!,
      workspaceId: SEED_APPLE_WORKSPACE_ID,
    });

    setup = { grantRoleId: grant!.role.id };
  });

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    });

    jest.useFakeTimers();
  });

  it.each(eachTestingContextFilter(testCases))(
    'should refuse $title',
    async ({ context }) => {
      const { errors } = await context.attempt(setup);

      expectOneNotInternalServerErrorSnapshot({ errors });
    },
  );
});
