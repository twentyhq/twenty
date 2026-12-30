import { randomUUID } from 'node:crypto';

import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { findApplicationGrantRole } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-grant-role.util';
import { installGrantApprovalApplicationVersion } from 'test/integration/metadata/suites/application-grant-role/utils/install-grant-approval-application-version.util';
import {
  findRoleManifest,
  withObjectRecordsPermissions,
} from 'test/integration/metadata/suites/application-grant-role/utils/save-application-grant-role.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { findManyObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/find-many-object-metadata.util';
import { upsertObjectPermissions } from 'test/integration/metadata/suites/object-permission/utils/upsert-object-permissions.util';
import { upsertPermissionFlags } from 'test/integration/metadata/suites/role-permission-flag/utils/upsert-permission-flags.util';
import { createRoleWithPermissionFlags } from 'test/integration/metadata/suites/role/utils/create-role-with-permission-flags.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { saveRole } from 'test/integration/metadata/suites/role/utils/save-role.util';
import { updateOneRole } from 'test/integration/metadata/suites/role/utils/update-one-role.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { type RoleManifest } from 'twenty-shared/application';
import { PermissionFlagType } from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  type EachTestingContext,
  eachTestingContextFilter,
} from 'twenty-shared/testing';
import { FeatureFlagKey } from 'twenty-shared/types';

import { type BaseGraphQLError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

jest.setTimeout(240000);

const APPLICATION_UNIVERSAL_IDENTIFIER = randomUUID();

type TestSetup = {
  grantRoleId: string;
  grantRole: RoleManifest;
  personObjectMetadataId: string;
};

type TestContext = {
  attempt: (setup: TestSetup) => Promise<{ errors: BaseGraphQLError[] }>;
};

const testCases: EachTestingContext<TestContext>[] = [
  {
    title: 'saveRole',
    context: {
      attempt: ({ grantRole }) =>
        saveRole({
          input: withObjectRecordsPermissions(grantRole, {
            objectUniversalIdentifier:
              STANDARD_OBJECTS.person.universalIdentifier,
            canReadAllRecords: true,
          }),
          token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
          expectToFail: true,
        }),
    },
  },
  {
    title: 'updateOneRole',
    context: {
      attempt: ({ grantRoleId }) =>
        updateOneRole({
          input: {
            idToUpdate: grantRoleId,
            updatePayload: { canReadAllObjectRecords: true },
          },
          token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
          expectToFail: true,
        }),
    },
  },
  {
    title: 'upsertObjectPermissions',
    context: {
      attempt: ({ grantRoleId, personObjectMetadataId }) =>
        upsertObjectPermissions({
          input: {
            roleId: grantRoleId,
            objectPermissions: [
              {
                objectMetadataId: personObjectMetadataId,
                canReadObjectRecords: true,
              },
            ],
          },
          token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
          expectToFail: true,
        }),
    },
  },
  {
    title: 'upsertPermissionFlags',
    context: {
      attempt: ({ grantRoleId }) =>
        upsertPermissionFlags({
          input: {
            roleId: grantRoleId,
            permissionFlagKeys: [PermissionFlagType.DATA_MODEL],
          },
          token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
          expectToFail: true,
        }),
    },
  },
];

describe('Editing an application grant role without the Applications permission should fail', () => {
  let setup: TestSetup;
  let memberRoleId: string;
  let rolesOnlyRoleId: string;

  beforeAll(async () => {
    jest.useRealTimers();

    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_APPLICATION_GRANT_EDIT_ENABLED,
      value: true,
      expectToFail: false,
    });

    const applicationId = await installGrantApprovalApplicationVersion({
      version: '1.0.0',
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      requestedRoleUniversalIdentifier: randomUUID(),
      request: { recordsPermissions: { objects: [] } },
    });
    const grantRoleId = (await findApplicationGrantRole({
      applicationId,
      workspaceId: SEED_APPLE_WORKSPACE_ID,
    }))!.role.id;

    const { objects } = await findManyObjectMetadata({
      input: { filter: {}, paging: { first: 1000 } },
      gqlFields: 'id nameSingular',
      expectToFail: false,
    });

    setup = {
      grantRoleId,
      grantRole: await findRoleManifest(grantRoleId),
      personObjectMetadataId: objects.find(
        ({ nameSingular }) => nameSingular === 'person',
      )!.id,
    };

    memberRoleId = (await findOneRoleByLabel({ label: 'Member' })).id;
    rolesOnlyRoleId = await createRoleWithPermissionFlags({
      permissionFlagKeys: [PermissionFlagType.ROLES],
    });

    await updateWorkspaceMemberRole({
      input: {
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
        roleId: rolesOnlyRoleId,
      },
      expectToFail: false,
    });
  });

  afterAll(async () => {
    await updateWorkspaceMemberRole({
      input: {
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
        roleId: memberRoleId,
      },
      expectToFail: false,
    });
    await deleteOneRole({ input: { idToDelete: rolesOnlyRoleId } });
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    });
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_APPLICATION_GRANT_EDIT_ENABLED,
      value: false,
      expectToFail: false,
    });

    jest.useFakeTimers();
  });

  it.each(eachTestingContextFilter(testCases))(
    'should refuse $title',
    async ({ context }) => {
      const { errors } = await context.attempt(setup);

      expectOneNotInternalServerErrorSnapshot({ errors });
      expect(await findRoleManifest(setup.grantRoleId)).toEqual(
        setup.grantRole,
      );
    },
  );
});
