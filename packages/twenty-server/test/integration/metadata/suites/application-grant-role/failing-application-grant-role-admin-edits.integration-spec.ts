import { randomUUID } from 'node:crypto';

import gql from 'graphql-tag';
import {
  findGrantObjectPermissionRows,
  findObjectMetadataIdByNameSingular,
  findValidationErrorCodes,
  removeGrantObjectPermission,
  updateGrantRole,
  upsertGrantObjectPermissions,
} from 'test/integration/metadata/suites/application-grant-role/utils/admin-grant-edit.util';
import {
  findApplicationGrantRole,
  findApplicationIdByUniversalIdentifier,
} from 'test/integration/metadata/suites/application-grant-role/utils/find-application-grant-role.util';
import { setApplicationGrantApprovalEnabled } from 'test/integration/metadata/suites/application-grant-role/utils/set-application-grant-approval-enabled.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { createAppTarball } from 'test/integration/metadata/suites/application/utils/create-app-tarball.util';
import { installApplication } from 'test/integration/metadata/suites/application/utils/install-application.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { uploadAppTarball } from 'test/integration/metadata/suites/application/utils/upload-app-tarball.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { createRoleWithPermissionFlags } from 'test/integration/metadata/suites/role/utils/create-role-with-permission-flags.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { type RoleManifest } from 'twenty-shared/application';
import { PermissionFlagType } from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { RowLevelPermissionPredicateOperand } from 'twenty-shared/types';

import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

jest.setTimeout(240000);

const APPLICATION_UNIVERSAL_IDENTIFIER = randomUUID();
const REQUESTED_ROLE_UNIVERSAL_IDENTIFIER = randomUUID();
const LOCAL_APPLICATION_UNIVERSAL_IDENTIFIER = randomUUID();
const LOCAL_REQUESTED_ROLE_UNIVERSAL_IDENTIFIER = randomUUID();

const REQUESTED_PERMISSION_REMOVED =
  'CANNOT_REMOVE_REQUESTED_APPLICATION_PERMISSION';
const ROLE_NOT_EDITABLE = 'ROLE_NOT_EDITABLE';

const buildRequestedRole = (universalIdentifier: string): RoleManifest => ({
  universalIdentifier,
  label: `Admin edit validation requested role ${universalIdentifier}`,
  canBeAssignedToUsers: false,
  canBeAssignedToApiKeys: false,
  canBeAssignedToAgents: false,
  recordsPermissions: {
    canReadAllRecords: true,
    objects: [
      {
        objectUniversalIdentifier: STANDARD_OBJECTS.person.universalIdentifier,
        canReadAllRecords: true,
        canUpdateAllRecords: true,
      },
    ],
  },
});

const installMarketplaceApplication = async () => {
  const tarball = await createAppTarball({
    'manifest.json': JSON.stringify(
      buildBaseManifest({
        appId: APPLICATION_UNIVERSAL_IDENTIFIER,
        roleId: REQUESTED_ROLE_UNIVERSAL_IDENTIFIER,
        overrides: {
          roles: [buildRequestedRole(REQUESTED_ROLE_UNIVERSAL_IDENTIFIER)],
        },
      }),
    ),
    'package.json': JSON.stringify({
      name: `test-application-admin-edit-validation-${APPLICATION_UNIVERSAL_IDENTIFIER}`,
      version: '1.0.0',
    }),
  });

  const { errors: uploadErrors } = await uploadAppTarball({
    tarballBuffer: tarball,
    universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  });

  expect(uploadErrors).toBeUndefined();

  const { errors: installErrors } = await installApplication({
    input: {
      universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      version: '1.0.0',
    },
    expectToFail: false,
  });

  expect(installErrors).toBeUndefined();
};

const findGrantRoleIdOrThrow = async (universalIdentifier: string) => {
  const applicationId = await findApplicationIdByUniversalIdentifier({
    universalIdentifier,
  });
  const grantRole = await findApplicationGrantRole({
    applicationId: applicationId!,
    workspaceId: SEED_APPLE_WORKSPACE_ID,
  });

  if (grantRole === undefined) {
    throw new Error(`Application ${universalIdentifier} has no grant role`);
  }

  return grantRole.role.id;
};

describe('Admin edits to an application grant are validated', () => {
  let grantRoleId: string;
  let personObjectMetadataId: string;
  let petObjectMetadataId: string;
  let fieldMetadataId: string;

  beforeAll(async () => {
    jest.useRealTimers();
    await setApplicationGrantApprovalEnabled(true);
    await installMarketplaceApplication();

    grantRoleId = await findGrantRoleIdOrThrow(
      APPLICATION_UNIVERSAL_IDENTIFIER,
    );
    personObjectMetadataId = await findObjectMetadataIdByNameSingular('person');
    petObjectMetadataId = await findObjectMetadataIdByNameSingular('pet');

    const [field] = await globalThis.testDataSource.query(
      `SELECT id FROM core."fieldMetadata" WHERE "objectMetadataId" = $1 AND name = 'name'`,
      [petObjectMetadataId],
    );

    fieldMetadataId = field.id;
  });

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    });
    await setApplicationGrantApprovalEnabled(false);
    jest.useFakeTimers();
  });

  it('refuses turning off an action the app asks for on an object', async () => {
    const { errors } = await upsertGrantObjectPermissions({
      roleId: grantRoleId,
      objectPermissions: [
        {
          objectMetadataId: personObjectMetadataId,
          canReadObjectRecords: true,
          canUpdateObjectRecords: false,
        },
      ],
    });

    expect(findValidationErrorCodes(errors)).toContain(
      REQUESTED_PERMISSION_REMOVED,
    );
  });

  it('refuses turning off a workspace-wide toggle the app asks for', async () => {
    const { errors } = await updateGrantRole({
      roleId: grantRoleId,
      update: { canReadAllObjectRecords: false },
    });

    expect(findValidationErrorCodes(errors)).toContain(
      REQUESTED_PERMISSION_REMOVED,
    );
  });

  it('allows adding an action the app does not ask for', async () => {
    const { errors } = await upsertGrantObjectPermissions({
      roleId: grantRoleId,
      objectPermissions: [
        {
          objectMetadataId: petObjectMetadataId,
          canReadObjectRecords: true,
          canDestroyObjectRecords: true,
        },
      ],
    });

    expect(errors).toBeUndefined();
  });

  it('refuses removing an object the app asks for', async () => {
    const { errors } = await removeGrantObjectPermission({
      roleId: grantRoleId,
      objectMetadataId: personObjectMetadataId,
    });

    expect(findValidationErrorCodes(errors)).toContain(
      REQUESTED_PERMISSION_REMOVED,
    );
    expect(
      (await findGrantObjectPermissionRows(grantRoleId)).map(
        ({ objectMetadataId }) => objectMetadataId,
      ),
    ).toContain(personObjectMetadataId);
  });

  it.each([
    ['the settings switch', { canUpdateAllSettings: true }],
    ['the tools switch', { canAccessAllTools: true }],
    ['the chat channels switch', { canAccessAllAgentChatChannels: true }],
    ['the label', { label: 'Renamed grant' }],
    ['the assignment flags', { canBeAssignedToUsers: true }],
  ])('refuses changing %s', async (_title, update) => {
    const { errors } = await updateGrantRole({ roleId: grantRoleId, update });

    expect(findValidationErrorCodes(errors)).toContain(ROLE_NOT_EDITABLE);
  });

  it('refuses a field permission', async () => {
    const response = await makeMetadataApiRequest({
      query: gql`
        mutation UpsertFieldPermissions(
          $upsertFieldPermissionsInput: UpsertFieldPermissionsInput!
        ) {
          upsertFieldPermissions(
            upsertFieldPermissionsInput: $upsertFieldPermissionsInput
          ) {
            id
          }
        }
      `,
      variables: {
        upsertFieldPermissionsInput: {
          roleId: grantRoleId,
          fieldPermissions: [
            {
              objectMetadataId: petObjectMetadataId,
              fieldMetadataId,
              canReadFieldValue: false,
            },
          ],
        },
      },
    });

    expect(findValidationErrorCodes(response.body.errors)).toContain(
      ROLE_NOT_EDITABLE,
    );
  });

  it('refuses a row-level rule', async () => {
    const response = await makeMetadataApiRequest({
      query: gql`
        mutation UpsertRowLevelPermissionRules(
          $input: UpsertRowLevelPermissionRulesInput!
        ) {
          upsertRowLevelPermissionRules(input: $input) {
            rules {
              id
            }
          }
        }
      `,
      variables: {
        input: {
          roleId: grantRoleId,
          objectMetadataId: petObjectMetadataId,
          rules: [
            {
              canReadRecords: true,
              predicates: [
                {
                  fieldMetadataId,
                  operand: RowLevelPermissionPredicateOperand.IS_NOT_NULL,
                },
              ],
            },
          ],
        },
      },
    });

    expect(findValidationErrorCodes(response.body.errors)).toContain(
      ROLE_NOT_EDITABLE,
    );
  });

  it('refuses a permission flag change', async () => {
    const response = await makeMetadataApiRequest({
      query: gql`
        mutation UpsertPermissionFlags(
          $upsertPermissionFlagsInput: UpsertPermissionFlagsInput!
        ) {
          upsertPermissionFlags(
            upsertPermissionFlagsInput: $upsertPermissionFlagsInput
          ) {
            id
          }
        }
      `,
      variables: {
        upsertPermissionFlagsInput: {
          roleId: grantRoleId,
          permissionFlagKeys: [PermissionFlagType.WORKFLOWS],
        },
      },
    });

    expect(findValidationErrorCodes(response.body.errors)).toContain(
      ROLE_NOT_EDITABLE,
    );
  });

  describe('a member with ROLES but not APPLICATIONS', () => {
    let memberRoleId: string;

    beforeAll(async () => {
      memberRoleId = (await findOneRoleByLabel({ label: 'Member' })).id;

      const rolesOnlyRoleId = await createRoleWithPermissionFlags({
        permissionFlagKeys: [PermissionFlagType.ROLES],
      });

      await updateWorkspaceMemberRole({
        expectToFail: false,
        input: {
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
          roleId: rolesOnlyRoleId,
        },
      });
    });

    afterAll(async () => {
      await updateWorkspaceMemberRole({
        input: {
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
          roleId: memberRoleId,
        },
      });
    });

    it('cannot edit a grant', async () => {
      const { errors } = await upsertGrantObjectPermissions({
        roleId: grantRoleId,
        objectPermissions: [
          {
            objectMetadataId: petObjectMetadataId,
            canReadObjectRecords: true,
          },
        ],
        token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      });

      expect(findValidationErrorCodes(errors)).toContain('FORBIDDEN');
    });
  });

  describe('a LOCAL app grant', () => {
    beforeAll(async () => {
      await setupApplicationForSync({
        applicationUniversalIdentifier: LOCAL_APPLICATION_UNIVERSAL_IDENTIFIER,
        name: 'Admin edit validation local app',
        description: 'LOCAL app whose grant mirrors its request',
        sourcePath: 'admin-edit-validation-local-app',
      });

      const { errors } = await syncApplication({
        manifest: buildBaseManifest({
          appId: LOCAL_APPLICATION_UNIVERSAL_IDENTIFIER,
          roleId: LOCAL_REQUESTED_ROLE_UNIVERSAL_IDENTIFIER,
          overrides: {
            roles: [
              buildRequestedRole(LOCAL_REQUESTED_ROLE_UNIVERSAL_IDENTIFIER),
            ],
          },
        }),
        expectToFail: false,
      });

      expect(errors).toBeUndefined();
    });

    afterAll(async () => {
      await cleanupApplicationAndAppRegistration({
        applicationUniversalIdentifier: LOCAL_APPLICATION_UNIVERSAL_IDENTIFIER,
      });
    });

    it('refuses editing the grant of a LOCAL app', async () => {
      const { errors } = await upsertGrantObjectPermissions({
        roleId: await findGrantRoleIdOrThrow(
          LOCAL_APPLICATION_UNIVERSAL_IDENTIFIER,
        ),
        objectPermissions: [
          { objectMetadataId: petObjectMetadataId, canReadObjectRecords: true },
        ],
      });

      expect(findValidationErrorCodes(errors)).toContain(ROLE_NOT_EDITABLE);
    });
  });
});
