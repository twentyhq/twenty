import { randomUUID } from 'node:crypto';

import gql from 'graphql-tag';
import { callMcpTool } from 'test/integration/graphql/suites/application-role-intersection/utils/call-mcp-tool.util';
import { captureCodeInterpreterSandboxToken } from 'test/integration/graphql/suites/user-session/utils/capture-code-interpreter-sandbox-token.util';
import { createOneOperation } from 'test/integration/graphql/utils/create-one-operation.util';
import { findOneOperation } from 'test/integration/graphql/utils/find-one-operation.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { findApplicationGrantRole } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-grant-role.util';
import { findRoleManifest } from 'test/integration/metadata/suites/application-grant-role/utils/save-application-grant-role.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { uninstallApplication } from 'test/integration/metadata/suites/application/utils/uninstall-application.util';
import { findManyObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/find-many-object-metadata.util';
import { upsertFieldPermissions } from 'test/integration/metadata/suites/field-permission/utils/upsert-field-permissions.util';
import { upsertPermissionFlags } from 'test/integration/metadata/suites/role-permission-flag/utils/upsert-permission-flags.util';
import { createOneRole } from 'test/integration/metadata/suites/role/utils/create-one-role.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { saveRole } from 'test/integration/metadata/suites/role/utils/save-role.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { clearOAuthRateLimits } from 'test/integration/oauth/utils/clear-oauth-rate-limits.util';
import {
  connectOAuthClient,
  connectOAuthClientWithoutMember,
  registerOAuthClient,
} from 'test/integration/oauth/utils/connect-oauth-client.util';
import { syncChannelVisibilityRules } from 'test/integration/permissions/channel-visibility/utils/sync-channel-visibility-rules.util';
import { upsertContainsRlsPredicate } from 'test/integration/graphql/utils/upsert-contains-rls-predicate.util';
import { makeRestApiRequest } from 'test/integration/rest/utils/make-rest-api-request.util';
import { findFieldMetadataIdByName } from 'test/integration/utils/find-field-metadata-id-by-name.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import {
  buildRecordsPermissions,
  type RoleManifest,
} from 'twenty-shared/application';
import {
  PermissionFlagType,
  SystemPermissionFlag,
} from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type BackfillOAuthClientGrantRolesCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-workspace-command-1798564042398-backfill-oauth-client-grant-roles.command';
import { buildRunLimits } from 'src/engine/core-modules/run-identity/utils/build-run-limits.util';
import { type UserWorkspaceAuthContextService } from 'src/engine/core-modules/user-workspace/services/user-workspace-auth-context.service';
import { type SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';

jest.setTimeout(240000);

const CLIENT_NAME = 'Grant role client';
const FULL_ACCESS = buildRecordsPermissions(() => true);
const READ_ONLY = buildRecordsPermissions(
  (action) => action === 'canReadAllRecords',
);

describe('Role of an OAuth client', () => {
  const recordName = `Grant role ${randomUUID()}`;

  let clientId: string;
  let applicationUniversalIdentifier: string;
  let applicationId: string;
  let adminClientToken: string;
  let memberClientToken: string;
  let companyId: string;

  const findGrantRole = (ofApplicationId = applicationId) =>
    findApplicationGrantRole({
      applicationId: ofApplicationId,
      workspaceId: SEED_APPLE_WORKSPACE_ID,
    });

  const findApplicationId = async (
    universalIdentifier = applicationUniversalIdentifier,
  ) => {
    const [application] = await global.testDataSource.query(
      `SELECT id FROM core."application"
       WHERE "universalIdentifier" = $1 AND "workspaceId" = $2 AND "deletedAt" IS NULL`,
      [universalIdentifier, SEED_APPLE_WORKSPACE_ID],
    );

    return application?.id;
  };

  const saveRecordsPermissions = async ({
    recordsPermissions,
    objects = [],
    token = APPLE_JANE_ADMIN_ACCESS_TOKEN,
    expectToFail = false,
  }: {
    recordsPermissions: typeof FULL_ACCESS;
    objects?: Awaited<
      ReturnType<typeof findRoleManifest>
    >['recordsPermissions']['objects'];
    token?: string;
    expectToFail?: boolean;
  }) => {
    const grantRole = await findGrantRole();

    return saveRole({
      expectToFail,
      token,
      input: {
        ...(await findRoleManifest(grantRole!.role.id)),
        recordsPermissions: { ...recordsPermissions, objects },
      },
    });
  };

  const create = ({
    token,
    objectMetadataSingularName = 'company',
  }: {
    token: string;
    objectMetadataSingularName?: string;
  }) =>
    createOneOperation({
      objectMetadataSingularName,
      input: { name: recordName },
      token,
    });

  const canReadCompany = async (token: string) => {
    const { data } = await findOneOperation({
      objectMetadataSingularName: 'company',
      gqlFields: 'id',
      filter: { id: { eq: companyId } },
      token,
    });

    return data?.findResponse?.id === companyId;
  };

  const resolveAuthContext = ({
    userWorkspaceId = USER_WORKSPACE_DATA_SEED_IDS.JANE,
    isClient = true,
  }: {
    userWorkspaceId?: string;
    isClient?: boolean;
  } = {}) =>
    getAppProviderByClassName<UserWorkspaceAuthContextService>(
      'UserWorkspaceAuthContextService',
    ).resolve({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      userWorkspaceId,
      ...(isClient ? { applicationId } : {}),
    });

  beforeAll(async () => {
    jest.useRealTimers();
    await clearOAuthRateLimits();
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_APPLICATION_GRANT_EDIT_ENABLED,
      value: true,
      expectToFail: false,
    });

    ({ clientId, applicationUniversalIdentifier } =
      await registerOAuthClient(CLIENT_NAME));

    adminClientToken = await connectOAuthClient({
      clientId,
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });
    memberClientToken = await connectOAuthClient({
      clientId,
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });
    applicationId = await findApplicationId();
    companyId = (await create({ token: APPLE_JANE_ADMIN_ACCESS_TOKEN })).data
      .createOneResponse.id;
  });

  afterEach(async () => {
    if (isDefined(await findGrantRole())) {
      await saveRecordsPermissions({ recordsPermissions: FULL_ACCESS });
    }
  });

  afterAll(async () => {
    for (const tableName of ['company', 'opportunity']) {
      await global.testDataSource.query(
        `DELETE FROM "${getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID)}"."${tableName}" WHERE name = $1`,
        [recordName],
      );
    }
    await global.testDataSource.query(
      `DELETE FROM core."appToken" WHERE context->>'clientId' = $1`,
      [clientId],
    );
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier,
    });
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_APPLICATION_GRANT_EDIT_ENABLED,
      value: false,
      expectToFail: false,
    });
  });

  it('is created with full access when a member connects the client', async () => {
    const grantRole = await findGrantRole();

    expect(grantRole!.role).toMatchObject({
      label: `${CLIENT_NAME} role`,
      isEditable: false,
      canBeAssignedToUsers: false,
      canBeAssignedToApplications: true,
    });
    expect(await findRoleManifest(grantRole!.role.id)).toMatchObject({
      canUpdateAllSettings: true,
      canAccessAllTools: true,
      canAccessAllInboxChannels: true,
      canAccessAllApplications: true,
      recordsPermissions: { ...FULL_ACCESS, objects: [] },
    });
  });

  it.each([
    {
      member: 'an admin',
      getTokens: () => [APPLE_JANE_ADMIN_ACCESS_TOKEN, adminClientToken],
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
    },
    {
      member: 'a member',
      getTokens: () => [APPLE_JONY_MEMBER_ACCESS_TOKEN, memberClientToken],
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
    },
  ])(
    'takes nothing away from $member by default',
    async ({ getTokens, userWorkspaceId }) => {
      const { objects } = await findManyObjectMetadata({
        input: { filter: { isActive: { is: true } }, paging: { first: 1000 } },
        gqlFields: 'namePlural',
        expectToFail: false,
      });
      const countRecords = async (token: string) => {
        const counts: Record<string, number | string> = {};

        for (const { namePlural } of objects) {
          const { body } = await makeGraphqlApiRequest(
            { query: gql(`{ ${namePlural} { totalCount } }`) },
            token,
          );

          counts[namePlural] =
            body.data?.[namePlural]?.totalCount ?? body.errors[0].message;
        }

        return counts;
      };
      const [memberToken, clientToken] = getTokens();

      await syncChannelVisibilityRules();

      const memberCounts = await countRecords(memberToken);

      expect(memberCounts.companies).toBeGreaterThan(0);
      expect(memberCounts.messages).toBeGreaterThan(0);
      expect(await countRecords(clientToken)).toEqual(memberCounts);

      const settingPermissionsService =
        getAppProviderByClassName<SettingPermissionsService>(
          'SettingPermissionsService',
        );
      const findPermissionFlags = async (isClient: boolean) => {
        const authContext = await resolveAuthContext({
          userWorkspaceId,
          isClient,
        });

        return Promise.all(
          Object.values(PermissionFlagType).map(async (permissionFlag) => [
            permissionFlag,
            await settingPermissionsService.hasPermissionFlag({
              authContext,
              permissionFlag,
            }),
          ]),
        );
      };

      expect(await findPermissionFlags(true)).toEqual(
        await findPermissionFlags(false),
      );
    },
  );

  it('limits records on the next request of the same token, and again once lifted', async () => {
    await saveRecordsPermissions({ recordsPermissions: READ_ONLY });

    expect(await canReadCompany(adminClientToken)).toBe(true);
    expect(
      (await create({ token: adminClientToken })).errors[0].extensions,
    ).toMatchObject({ code: 'FORBIDDEN', subCode: 'PERMISSION_DENIED' });

    const refused = await makeRestApiRequest({
      method: 'patch',
      path: `/companies/${companyId}`,
      body: { name: recordName },
      bearer: adminClientToken,
    });

    expect(refused.status).toBe(403);
    // Reconnecting would not help, so the client must not be asked for more scopes
    expect(refused.headers['www-authenticate']).toBeUndefined();

    const { content } = await callMcpTool({
      toolName: 'update_record',
      toolArguments: {
        objectName: 'company',
        id: companyId,
        data: { name: recordName },
      },
      token: adminClientToken,
    });

    expect(JSON.parse(content[0].text)).toMatchObject({ success: false });

    // The session of the same admin is not limited
    expect(
      (await create({ token: APPLE_JANE_ADMIN_ACCESS_TOKEN })).errors,
    ).toBeUndefined();

    await saveRecordsPermissions({ recordsPermissions: FULL_ACCESS });

    expect((await create({ token: adminClientToken })).errors).toBeUndefined();
  });

  it('limits a single object', async () => {
    await saveRecordsPermissions({
      recordsPermissions: FULL_ACCESS,
      objects: [
        {
          objectUniversalIdentifier:
            STANDARD_OBJECTS.company.universalIdentifier,
          ...READ_ONLY,
        },
      ],
    });

    expect(await canReadCompany(adminClientToken)).toBe(true);
    expect((await create({ token: adminClientToken })).errors).toBeDefined();
    expect(
      (
        await create({
          token: adminClientToken,
          objectMetadataSingularName: 'opportunity',
        })
      ).errors,
    ).toBeUndefined();
  });

  it('limits settings and actions, and lets an admin keep some of them', async () => {
    const saveAccess = async (access: Partial<RoleManifest>) =>
      saveRole({
        expectToFail: false,
        input: {
          ...(await findRoleManifest((await findGrantRole())!.role.id)),
          ...access,
        },
      });
    const hasPermissionFlag = async (permissionFlag: PermissionFlagType) =>
      getAppProviderByClassName<SettingPermissionsService>(
        'SettingPermissionsService',
      ).hasPermissionFlag({
        authContext: await resolveAuthContext(),
        permissionFlag,
      });

    await saveAccess({
      canUpdateAllSettings: false,
      canAccessAllTools: false,
      permissionFlagUniversalIdentifiers: [SystemPermissionFlag.VIEWS],
    });

    expect(await hasPermissionFlag(PermissionFlagType.VIEWS)).toBe(true);
    expect(
      await hasPermissionFlag(PermissionFlagType.API_KEYS_AND_WEBHOOKS),
    ).toBe(false);
    expect(await hasPermissionFlag(PermissionFlagType.SEND_EMAIL_TOOL)).toBe(
      false,
    );
    expect((await create({ token: adminClientToken })).errors).toBeUndefined();

    await saveAccess({
      canUpdateAllSettings: true,
      canAccessAllTools: true,
      permissionFlagUniversalIdentifiers: [],
    });

    expect(
      await hasPermissionFlag(PermissionFlagType.API_KEYS_AND_WEBHOOKS),
    ).toBe(true);
  });

  it('keeps its limit when a member reconnects the client', async () => {
    await saveRecordsPermissions({ recordsPermissions: READ_ONLY });

    const token = await connectOAuthClient({
      clientId,
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    expect((await create({ token })).errors).toBeDefined();
  });

  it('leaves what a client requests in force on top of its own role', async () => {
    const { data } = await createOneRole({
      input: {
        label: `Requested by a client ${randomUUID()}`,
        canReadAllObjectRecords: true,
        canUpdateAllSettings: false,
      },
      expectToFail: false,
    });
    const requestedRoleId = data.createOneRole.id;
    const setRequestedRole = async (roleId: string | null) => {
      await global.testDataSource.query(
        `UPDATE core."application" SET "requestedRoleId" = $1 WHERE id = $2`,
        [roleId, applicationId],
      );
      await getAppProviderByClassName<WorkspaceCacheService>(
        'WorkspaceCacheService',
      ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, [
        'flatApplicationMaps',
      ]);
    };
    const findReadCompanyErrors = async (gqlFields: string) =>
      (
        await findOneOperation({
          objectMetadataSingularName: 'company',
          gqlFields,
          filter: { id: { eq: companyId } },
          token: adminClientToken,
        })
      ).errors;

    const objectMetadataId = await findObjectMetadataIdByName('company');

    await upsertFieldPermissions({
      input: {
        roleId: requestedRoleId,
        fieldPermissions: [
          {
            objectMetadataId,
            fieldMetadataId: await findFieldMetadataIdByName({
              objectMetadataId,
              fieldName: 'linkedinLink',
            }),
            canReadFieldValue: false,
          },
        ],
      },
      expectToFail: false,
    });

    try {
      expect(
        await findReadCompanyErrors('id linkedinLink { primaryLinkUrl }'),
      ).toBeUndefined();

      await setRequestedRole(requestedRoleId);

      expect(await findReadCompanyErrors('id')).toBeUndefined();
      expect(
        await findReadCompanyErrors('id linkedinLink { primaryLinkUrl }'),
      ).toBeDefined();
      expect((await create({ token: adminClientToken })).errors).toBeDefined();

      await upsertContainsRlsPredicate({
        roleId: requestedRoleId,
        objectNameSingular: 'company',
        fieldName: 'name',
        value: randomUUID(),
        ruleGrants: { canReadRecords: true },
      });

      expect(await canReadCompany(adminClientToken)).toBe(false);
      expect(await canReadCompany(APPLE_JANE_ADMIN_ACCESS_TOKEN)).toBe(true);
    } finally {
      await setRequestedRole(null);
      await deleteOneRole({ input: { idToDelete: requestedRoleId } });
    }
  });

  it('gives the client no rights when it acts without a member', async () => {
    const memberlessToken = await connectOAuthClientWithoutMember(clientId);
    const { data, errors } = await findOneOperation({
      objectMetadataSingularName: 'company',
      gqlFields: 'id',
      filter: { id: { eq: companyId } },
      token: memberlessToken,
    });

    expect(data?.findResponse ?? null).toBeNull();
    expect(errors[0].extensions.code).toBe('FORBIDDEN');
    expect((await create({ token: memberlessToken })).errors).toBeDefined();
    expect(
      await getAppProviderByClassName<SettingPermissionsService>(
        'SettingPermissionsService',
      ).applicationHasPermissionFlag({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        applicationId,
        permissionFlag: PermissionFlagType.WORKFLOWS,
      }),
    ).toBe(false);
  });

  it('cannot be changed by the client itself', async () => {
    await saveRecordsPermissions({ recordsPermissions: READ_ONLY });

    const { errors } = await saveRecordsPermissions({
      recordsPermissions: FULL_ACCESS,
      token: adminClientToken,
      expectToFail: true,
    });

    expect(errors[0].extensions.code).toBe('FORBIDDEN');

    const grantRoleId = (await findGrantRole())!.role.id;
    const grantRole = await findRoleManifest(grantRoleId);

    const { errors: permissionFlagErrors } = await upsertPermissionFlags({
      input: {
        roleId: grantRoleId,
        permissionFlagUniversalIdentifiers: [SystemPermissionFlag.VIEWS],
      },
      token: adminClientToken,
      expectToFail: true,
    });

    expect(permissionFlagErrors[0].extensions).toMatchObject({
      code: 'FORBIDDEN',
      subCode: 'PERMISSION_DENIED',
    });
    expect(await findRoleManifest(grantRoleId)).toEqual(grantRole);

    const { content } = await callMcpTool({
      toolName: 'save_role',
      toolArguments: {
        id: grantRoleId,
        canUpdateAllRecords: true,
      },
      token: adminClientToken,
    });

    expect(JSON.parse(content[0].text)).toMatchObject({ success: false });
    expect((await create({ token: adminClientToken })).errors).toBeDefined();
  });

  it('follows the client into the work it starts', async () => {
    const authContext = await resolveAuthContext();

    // An agent answers through its own application, so the client is only left in the limits of the run
    const captureSandboxToken = async () =>
      (await captureCodeInterpreterSandboxToken({
        authContext: {
          ...(await resolveAuthContext({ isClient: false })),
          limits: buildRunLimits(authContext),
        },
      }))!;
    const sandboxToken = await captureSandboxToken();

    expect((await create({ token: sandboxToken })).errors).toBeUndefined();

    await saveRecordsPermissions({ recordsPermissions: READ_ONLY });

    expect(await canReadCompany(sandboxToken)).toBe(true);
    expect((await create({ token: sandboxToken })).errors).toBeDefined();
  });

  it('is given by the upgrade to every client without one, once', async () => {
    const otherClient = await registerOAuthClient(CLIENT_NAME);

    await connectOAuthClient({
      clientId: otherClient.clientId,
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });
    const otherApplicationId = await findApplicationId(
      otherClient.applicationUniversalIdentifier,
    );
    const command =
      getAppProviderByClassName<BackfillOAuthClientGrantRolesCommand>(
        'BackfillOAuthClientGrantRolesCommand',
      );
    const runUpgrade = (dryRun = false) =>
      command.runOnWorkspace({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        options: { dryRun },
        index: 0,
        total: 1,
        dataSource: global.testDataSource,
      });

    for (const applicationIdToReset of [applicationId, otherApplicationId]) {
      await getAppProviderByClassName<{
        deleteGrantRole: (args: {
          workspaceId: string;
          applicationId: string;
        }) => Promise<void>;
      }>('ApplicationGrantRoleService').deleteGrantRole({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        applicationId: applicationIdToReset,
      });
    }

    expect((await create({ token: adminClientToken })).errors).toBeUndefined();

    await runUpgrade(true);
    expect(await findGrantRole()).toBeUndefined();

    await runUpgrade();
    const grantRole = await findGrantRole();
    const otherGrantRole = await findGrantRole(otherApplicationId);

    for (const { role } of [grantRole!, otherGrantRole!]) {
      expect(await findRoleManifest(role.id)).toMatchObject({
        canUpdateAllSettings: true,
        recordsPermissions: { ...FULL_ACCESS, objects: [] },
      });
    }
    expect([grantRole!.role.label, otherGrantRole!.role.label].sort()).toEqual([
      `${CLIENT_NAME} role`,
      `${CLIENT_NAME} role 2`,
    ]);

    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier:
        otherClient.applicationUniversalIdentifier,
    });

    await saveRecordsPermissions({ recordsPermissions: READ_ONLY });
    await runUpgrade();

    expect(await findGrantRole()).toEqual(grantRole);
    expect((await create({ token: adminClientToken })).errors).toBeDefined();
  });

  it('goes away with the client', async () => {
    const { role } = (await findGrantRole())!;

    await uninstallApplication({
      universalIdentifier: applicationUniversalIdentifier,
      expectToFail: false,
    });

    expect(
      await global.testDataSource.query(
        `SELECT id FROM core."role" WHERE id = $1`,
        [role.id],
      ),
    ).toEqual([]);
  });
});
