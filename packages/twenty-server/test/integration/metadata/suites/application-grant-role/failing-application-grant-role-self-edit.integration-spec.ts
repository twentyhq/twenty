import { randomUUID } from 'node:crypto';

import { findApplicationGrantRole } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-grant-role.util';
import { installGrantApprovalApplicationVersion } from 'test/integration/metadata/suites/application-grant-role/utils/install-grant-approval-application-version.util';
import {
  findRoleManifest,
  findValidationErrorCodes,
  withObjectRecordsPermissions,
} from 'test/integration/metadata/suites/application-grant-role/utils/save-application-grant-role.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { findManyObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/find-many-object-metadata.util';
import { upsertObjectPermissions } from 'test/integration/metadata/suites/object-permission/utils/upsert-object-permissions.util';
import { upsertPermissionFlags } from 'test/integration/metadata/suites/role-permission-flag/utils/upsert-permission-flags.util';
import { saveRole } from 'test/integration/metadata/suites/role/utils/save-role.util';
import { updateOneRole } from 'test/integration/metadata/suites/role/utils/update-one-role.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { generateAppleAdminApplicationTokenPair } from 'test/integration/utils/generate-apple-admin-application-token-pair.util';
import { type RoleManifest } from 'twenty-shared/application';
import { PermissionFlagType } from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  type EachTestingContext,
  eachTestingContextFilter,
} from 'twenty-shared/testing';
import { FeatureFlagKey } from 'twenty-shared/types';

import { type BaseGraphQLError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { PermissionsExceptionCode } from 'src/engine/permissions/permissions.exception';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

jest.setTimeout(240000);

const APPLICATION_UNIVERSAL_IDENTIFIER = randomUUID();

type TestSetup = {
  grantRoleId: string;
  grantRole: RoleManifest;
  personObjectMetadataId: string;
  applicationToken: string;
};

type TestContext = {
  attempt: (setup: TestSetup) => Promise<{ errors: BaseGraphQLError[] }>;
};

// upsertPermissionFlags is the surface the grant-edit feature left open; the
// others already go through assertCanEditRoleOrThrow and are here for regression.
const testCases: EachTestingContext<TestContext>[] = [
  {
    title: 'upsertPermissionFlags',
    context: {
      attempt: ({ grantRoleId, applicationToken }) =>
        upsertPermissionFlags({
          input: {
            roleId: grantRoleId,
            permissionFlagKeys: [PermissionFlagType.DATA_MODEL],
          },
          token: applicationToken,
          expectToFail: true,
        }),
    },
  },
  {
    title: 'saveRole',
    context: {
      attempt: ({ grantRole, applicationToken }) =>
        saveRole({
          input: withObjectRecordsPermissions(grantRole, {
            objectUniversalIdentifier:
              STANDARD_OBJECTS.person.universalIdentifier,
            canReadAllRecords: true,
          }),
          token: applicationToken,
          expectToFail: true,
        }),
    },
  },
  {
    title: 'updateOneRole',
    context: {
      attempt: ({ grantRoleId, applicationToken }) =>
        updateOneRole({
          input: {
            idToUpdate: grantRoleId,
            updatePayload: { canReadAllObjectRecords: true },
          },
          token: applicationToken,
          expectToFail: true,
        }),
    },
  },
  {
    title: 'upsertObjectPermissions',
    context: {
      attempt: ({ grantRoleId, personObjectMetadataId, applicationToken }) =>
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
          token: applicationToken,
          expectToFail: true,
        }),
    },
  },
];

describe('An application editing its own grant through its own token should fail', () => {
  let setup: TestSetup;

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

    // A session-bound admin application token: a user session, so it clears the
    // ROLES-gated write policy a bare application token never would, yet it is
    // still acting for the app and must be refused all the same.
    const { applicationAccessToken } =
      await generateAppleAdminApplicationTokenPair({ applicationId });

    setup = {
      grantRoleId,
      grantRole: await findRoleManifest(grantRoleId),
      personObjectMetadataId: objects.find(
        ({ nameSingular }) => nameSingular === 'person',
      )!.id,
      applicationToken: applicationAccessToken.token,
    };
  });

  afterAll(async () => {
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

      expect(findValidationErrorCodes(errors)).toContain(
        PermissionsExceptionCode.PERMISSION_DENIED,
      );
      expect(await findRoleManifest(setup.grantRoleId)).toEqual(
        setup.grantRole,
      );
    },
  );
});
