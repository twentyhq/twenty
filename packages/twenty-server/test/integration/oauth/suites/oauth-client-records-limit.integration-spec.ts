import { randomUUID } from 'node:crypto';

import gql from 'graphql-tag';
import { callMcpTool } from 'test/integration/graphql/suites/application-role-intersection/utils/call-mcp-tool.util';
import { captureCodeInterpreterSandboxToken } from 'test/integration/graphql/suites/user-session/utils/capture-code-interpreter-sandbox-token.util';
import {
  createCoreWorkflow,
  deleteCoreWorkflows,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { runWorkflowThroughMcp } from 'test/integration/graphql/suites/workflow/utils/run-workflow-through-mcp.util';
import { createOneOperation } from 'test/integration/graphql/utils/create-one-operation.util';
import { findOneOperation } from 'test/integration/graphql/utils/find-one-operation.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationWithResources } from 'test/integration/metadata/suites/application/utils/setup-application-with-resources.util';
import { createOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/create-one-field-metadata.util';
import { deleteOneFieldMetadataQueryFactory } from 'test/integration/metadata/suites/field-metadata/utils/delete-one-field-metadata-query-factory.util';
import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { deleteOneObjectMetadataQueryFactory } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata-query-factory.util';
import { updateOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/update-one-object-metadata.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { findRoles } from 'test/integration/metadata/suites/role/utils/find-roles.util';
import { saveRole } from 'test/integration/metadata/suites/role/utils/save-role.util';
import { updateOneRole } from 'test/integration/metadata/suites/role/utils/update-one-role.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { clearOAuthRateLimits } from 'test/integration/oauth/utils/clear-oauth-rate-limits.util';
import {
  connectOAuthClient,
  connectOAuthClientWithoutMember,
  registerOAuthClient,
} from 'test/integration/oauth/utils/connect-oauth-client.util';
import { saveOAuthClientRecordsLimit } from 'test/integration/oauth/utils/save-oauth-client-records-limit.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { makeRestApiRequest } from 'test/integration/rest/utils/make-rest-api-request.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { buildRecordsPermissions } from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { FeatureFlagKey, FieldMetadataType } from 'twenty-shared/types';

import { type RecordExportWorkspaceService } from 'src/engine/core-modules/record-export/services/record-export.workspace-service';
import { type UserWorkspaceAuthContextService } from 'src/engine/core-modules/user-workspace/services/user-workspace-auth-context.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

jest.setTimeout(240000);

const CLIENT_NAME = 'Records limit client';
const FULL_ACCESS = buildRecordsPermissions(() => true);
const READ_ONLY = buildRecordsPermissions(
  (action) => action === 'canReadAllRecords',
);

describe('Limit an admin sets on what an OAuth client does with records', () => {
  const companyNamePrefix = `Records limit ${randomUUID()}`;

  let clientId: string;
  let applicationUniversalIdentifier: string;
  let applicationId: string;
  let adminClientToken: string;
  let memberClientToken: string;
  let companyId: string;

  const setLimit = (recordsPermissions = READ_ONLY) =>
    saveOAuthClientRecordsLimit({ applicationId, recordsPermissions });

  const createCompany = async (token: string) => {
    const { data, errors } = await createOneOperation({
      objectMetadataSingularName: 'company',
      input: { name: `${companyNamePrefix} ${randomUUID()}` },
      token,
    });

    return { id: data.createOneResponse?.id, errors };
  };

  const canReadCompany = async (token: string) => {
    const { data } = await findOneOperation({
      objectMetadataSingularName: 'company',
      gqlFields: 'id',
      filter: { id: { eq: companyId } },
      token,
    });

    return data.findResponse?.id === companyId;
  };

  const findLimitingRole = async () => {
    const { data } = await findRoles({
      gqlFields: 'id label',
      expectToFail: false,
    });

    return data.getRoles.find(({ label }) => label === `${CLIENT_NAME} role`);
  };

  const resolveQueuedAuthContext = () =>
    getAppProviderByClassName<UserWorkspaceAuthContextService>(
      'UserWorkspaceAuthContextService',
    ).resolve({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
      applicationId,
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

    [{ id: applicationId }] = await global.testDataSource.query(
      `SELECT id FROM core."application"
       WHERE "universalIdentifier" = $1 AND "workspaceId" = $2`,
      [applicationUniversalIdentifier, SEED_APPLE_WORKSPACE_ID],
    );

    companyId = (await createCompany(APPLE_JANE_ADMIN_ACCESS_TOKEN)).id;
  });

  beforeEach(async () => {
    await setLimit(FULL_ACCESS);
  });

  afterAll(async () => {
    await global.testDataSource.query(
      `DELETE FROM "${getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID)}"."company"
       WHERE name LIKE $1`,
      [`${companyNamePrefix}%`],
    );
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

  it('has no role and full access until an admin limits it', async () => {
    expect(await findLimitingRole()).toBeUndefined();
    expect(await canReadCompany(adminClientToken)).toBe(true);
    expect((await createCompany(adminClientToken)).errors).toBeUndefined();
  });

  it('reads but does not write through GraphQL, and writes again on the same token once the limit is lifted', async () => {
    await setLimit();

    expect(await canReadCompany(adminClientToken)).toBe(true);

    const { errors } = await createCompany(adminClientToken);

    expect(errors[0].extensions).toMatchObject({
      code: 'FORBIDDEN',
      subCode: 'PERMISSION_DENIED',
    });
    expect(
      (await createCompany(APPLE_JANE_ADMIN_ACCESS_TOKEN)).errors,
    ).toBeUndefined();

    await setLimit(FULL_ACCESS);

    expect(await findLimitingRole()).toBeUndefined();
    expect((await createCompany(adminClientToken)).errors).toBeUndefined();
  });

  it('reads but does not write through REST', async () => {
    const renameCompany = () =>
      makeRestApiRequest({
        method: 'patch',
        path: `/companies/${companyId}`,
        body: { name: `${companyNamePrefix} renamed` },
        bearer: adminClientToken,
      });

    await setLimit();

    await makeRestApiRequest({
      method: 'get',
      path: `/companies/${companyId}`,
      bearer: adminClientToken,
    }).expect(200);

    const refused = await renameCompany();

    expect(refused.status).toBe(403);
    // Reconnecting would not help, so the client must not be asked for more scopes
    expect(refused.headers['www-authenticate']).toBeUndefined();

    await setLimit(FULL_ACCESS);
    await renameCompany().expect(200);
  });

  it('reads but does not write through MCP', async () => {
    const callTool = async (toolName: string, toolArguments: object) => {
      const { content } = await callMcpTool({
        toolName,
        toolArguments: { objectName: 'company', ...toolArguments },
        token: adminClientToken,
      });

      return JSON.parse(content[0].text);
    };
    const findCompany = () =>
      callTool('find_records', {
        select: ['id'],
        filter: { id: { eq: companyId } },
      });
    const updateCompany = () =>
      callTool('update_record', {
        id: companyId,
        data: { name: `${companyNamePrefix} through MCP` },
      });

    await setLimit();

    expect(await findCompany()).toMatchObject({ success: true });
    expect(await updateCompany()).toMatchObject({
      success: false,
      error: expect.stringContaining('your role does not allow it'),
    });

    await setLimit(FULL_ACCESS);

    expect(await updateCompany()).toMatchObject({ success: true });
  });

  it('limits a single object, and nothing else once it is lifted', async () => {
    const createOpportunity = async () =>
      createOneOperation({
        objectMetadataSingularName: 'opportunity',
        input: { name: companyNamePrefix },
        token: adminClientToken,
      });
    const { data } = await saveOAuthClientRecordsLimit({
      applicationId,
      recordsPermissions: FULL_ACCESS,
      objects: [
        {
          objectUniversalIdentifier:
            STANDARD_OBJECTS.company.universalIdentifier,
          canReadAllRecords: true,
          canUpdateAllRecords: false,
        },
      ],
    });

    try {
      expect(
        data.saveOAuthClientRecordsLimit.oAuthClientRecordsLimit,
      ).toMatchObject({
        ...FULL_ACCESS,
        objects: [
          {
            objectUniversalIdentifier:
              STANDARD_OBJECTS.company.universalIdentifier,
            // No screen shows creation, so it follows edit
            canCreateAllRecords: false,
            canUpdateAllRecords: false,
          },
        ],
      });
      expect(await canReadCompany(adminClientToken)).toBe(true);
      expect(
        (await createCompany(adminClientToken)).errors[0].extensions.code,
      ).toBe('FORBIDDEN');
      expect((await createOpportunity()).errors).toBeUndefined();

      await setLimit(FULL_ACCESS);

      expect(await findLimitingRole()).toBeUndefined();
      expect((await createCompany(adminClientToken)).errors).toBeUndefined();
    } finally {
      await global.testDataSource.query(
        `DELETE FROM "${getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID)}"."opportunity"
         WHERE name = $1`,
        [companyNamePrefix],
      );
    }
  });

  it('does not write system objects either', async () => {
    const { data } = await createOneOperation({
      objectMetadataSingularName: 'messageList',
      input: { name: `${companyNamePrefix} list` },
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });
    const duplicateMessageList = () =>
      makeMetadataApiRequest(
        {
          query: gql`
            mutation DuplicateMessageList($id: UUID!) {
              duplicateMessageList(id: $id) {
                id
              }
            }
          `,
          variables: { id: data.createOneResponse.id },
        },
        adminClientToken,
      );

    try {
      await setLimit();

      const { errors } = await createOneOperation({
        objectMetadataSingularName: 'messageList',
        input: { name: `${companyNamePrefix} list` },
        token: adminClientToken,
      });

      expect(errors[0].extensions.code).toBe('FORBIDDEN');
      expect(
        (await duplicateMessageList()).body.errors?.[0].extensions.code,
      ).toBe('FORBIDDEN');

      await setLimit(FULL_ACCESS);

      expect((await duplicateMessageList()).body.errors).toBeUndefined();
    } finally {
      await global.testDataSource.query(
        `DELETE FROM "${getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID)}"."messageList"
         WHERE name LIKE $1`,
        [`${companyNamePrefix}%`],
      );
    }
  });

  it('keeps the permissions that do not get around it', async () => {
    await setLimit(buildRecordsPermissions(() => false));

    expect(await canReadCompany(adminClientToken)).toBe(false);

    await findRoles({ expectToFail: false, token: adminClientToken });
    await expect(
      getAppProviderByClassName<RecordExportWorkspaceService>(
        'RecordExportWorkspaceService',
      ).assertCanExport(await resolveQueuedAuthContext()),
    ).resolves.toBeDefined();
  });

  it('never gives a member more than their own role', async () => {
    const roleUniversalIdentifier = randomUUID();
    const memberRoleId = (await findOneRoleByLabel({ label: 'Member' })).id;

    const { data } = await saveRole({
      expectToFail: false,
      input: {
        universalIdentifier: roleUniversalIdentifier,
        label: 'Records limit reader',
        canBeAssignedToUsers: true,
        canAccessAllApplications: true,
        recordsPermissions: { canReadAllRecords: true, objects: [] },
      },
    });

    try {
      await updateWorkspaceMemberRole({
        input: {
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
          roleId: data.saveRole.id,
        },
      });
      await setLimit({ ...FULL_ACCESS, canDestroyAllRecords: false });

      expect((await createCompany(adminClientToken)).errors).toBeUndefined();
      expect(await canReadCompany(memberClientToken)).toBe(true);
      expect((await createCompany(memberClientToken)).errors).toBeDefined();
    } finally {
      await updateWorkspaceMemberRole({
        input: {
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
          roleId: memberRoleId,
        },
      });
      await deleteOneRole({
        expectToFail: false,
        input: { idToDelete: data.saveRole.id },
      });
    }
  });

  it('gives the client no rights of its own when it acts without a member', async () => {
    const memberlessToken = await connectOAuthClientWithoutMember(clientId);

    const expectNoRights = async () => {
      const { data, errors } = await findOneOperation({
        objectMetadataSingularName: 'company',
        gqlFields: 'id',
        filter: { id: { eq: companyId } },
        token: memberlessToken,
      });

      expect(data?.findResponse ?? null).toBeNull();
      expect(errors[0].extensions.code).toBe('FORBIDDEN');
      expect((await createCompany(memberlessToken)).errors).toBeDefined();
    };

    await expectNoRights();

    await setLimit({ ...FULL_ACCESS, canDestroyAllRecords: false });

    expect(await findLimitingRole()).toBeDefined();
    await expectNoRights();
  });

  it('cannot be lifted by the client, or by editing or deleting its role', async () => {
    await setLimit();

    const limitingRole = await findLimitingRole();

    await saveOAuthClientRecordsLimit({
      applicationId,
      recordsPermissions: FULL_ACCESS,
      token: adminClientToken,
      expectToFail: true,
    });

    for (const token of [adminClientToken, APPLE_JANE_ADMIN_ACCESS_TOKEN]) {
      await updateOneRole({
        expectToFail: true,
        token,
        input: {
          idToUpdate: limitingRole!.id,
          updatePayload: { canUpdateAllObjectRecords: true },
        },
      });
      await deleteOneRole({
        expectToFail: true,
        token,
        input: { idToDelete: limitingRole!.id },
      });
    }

    expect((await createCompany(adminClientToken)).errors).toBeDefined();
  });

  it('withholds the settings that would let the client get around it, and gives them back', async () => {
    // Past the permission check, each of these stops on its own input or changes nothing
    const attempts: Record<string, string> = {
      applicationRegistration:
        'mutation { createApplicationRegistration(input: { name: "", universalIdentifier: "invalid" }) { clientSecret } }',
      webhook: `mutation { createWebhook(input: { targetUrl: "https://example.com", operations: ["company.*"], roleId: "${randomUUID()}" }) { id } }`,
      invitation: 'mutation { sendInvitations(emails: []) { success } }',
      identityProvider:
        'mutation { createOIDCIdentityProvider(input: { name: "Escape", issuer: "https://idp.invalid", clientID: "id", clientSecret: "secret" }) { id } }',
      applicationCode: `mutation { createDevelopmentApplication(universalIdentifier: "${randomUUID()}", name: "Escape") { id } }`,
      applicationUpload: `mutation { completeAppTarballUpload(fileId: "${randomUUID()}") { id } }`,
      agent: `mutation { updateWorkspace(data: { aiEvaluationModelId: "invalid" }) { id } }`,
      workspace:
        'mutation { updateWorkspace(data: { trashRetentionDays: 14 }) { id } }',
    };

    const findRefusedAttempts = async () => {
      const refusedAttempts: string[] = [];

      for (const [name, mutation] of Object.entries(attempts)) {
        const { body } = await makeMetadataApiRequest(
          { query: gql(mutation) },
          adminClientToken,
        );

        if (body.errors?.[0]?.extensions?.code === 'FORBIDDEN') {
          refusedAttempts.push(name);
        }
      }

      return refusedAttempts;
    };

    expect(await findRefusedAttempts()).toEqual([]);

    await setLimit();

    expect(await findRefusedAttempts()).toEqual(Object.keys(attempts));

    await setLimit(FULL_ACCESS);

    expect(await findRefusedAttempts()).toEqual([]);
  });

  it('does not let the client delete records by deleting their object or field', async () => {
    const { data: objectData } = await createOneObjectMetadata({
      expectToFail: false,
      input: {
        nameSingular: 'limitedClientThing',
        namePlural: 'limitedClientThings',
        labelSingular: 'Limited client thing',
        labelPlural: 'Limited client things',
        icon: 'IconBox',
      },
    });
    const objectMetadataId = objectData.createOneObject.id;
    const deleteObject = (token: string) =>
      makeMetadataApiRequest(
        deleteOneObjectMetadataQueryFactory({
          input: { idToDelete: objectMetadataId },
        }),
        token,
      );

    try {
      const { data: fieldData } = await createOneFieldMetadata({
        expectToFail: false,
        input: {
          objectMetadataId,
          type: FieldMetadataType.TEXT,
          name: 'limitedClientField',
          label: 'Limited client field',
        },
      });
      const deleteField = () =>
        makeMetadataApiRequest(
          deleteOneFieldMetadataQueryFactory({
            input: { idToDelete: fieldData.createOneField.id },
          }),
          adminClientToken,
        );

      await setLimit();

      for (const { body } of [
        await deleteField(),
        await deleteObject(adminClientToken),
      ]) {
        expect(body.errors[0].extensions.code).toBe('FORBIDDEN');
      }

      await setLimit(FULL_ACCESS);

      expect((await deleteField()).body.errors).toBeUndefined();
    } finally {
      await updateOneObjectMetadata({
        expectToFail: false,
        input: {
          idToUpdate: objectMetadataId,
          updatePayload: { isActive: false },
        },
      });
      await deleteObject(APPLE_JANE_ADMIN_ACCESS_TOKEN);
    }
  });

  it('keeps the client away from workflows, whose own triggers run with the full role of the member', async () => {
    const { coreWorkflowId, coreWorkflowVersionId } = await createCoreWorkflow({
      name: `${companyNamePrefix} workflow`,
      token: adminClientToken,
    });

    await setLimit();

    const { body } = await makeGraphqlApiRequest(
      {
        query: gql`
          mutation CreateCoreWorkflow($input: CreateCoreWorkflowInput!) {
            createCoreWorkflow(input: $input) {
              id
            }
          }
        `,
        variables: { input: { name: 'Escape' } },
      },
      adminClientToken,
    );

    expect(body.errors[0].extensions.code).toBe('FORBIDDEN');
    expect(
      await runWorkflowThroughMcp({
        coreWorkflowVersionId,
        token: adminClientToken,
      }),
    ).toMatchObject({ success: false });

    await deleteCoreWorkflows({ coreWorkflowIds: [coreWorkflowId] });
  });

  it('follows the client into queued work, and into the tokens that work hands out', async () => {
    const { workspaceCustomFlatApplication } = await getAppProviderByClassName<{
      findWorkspaceTwentyStandardAndCustomApplicationOrThrow: (args: {
        workspaceId: string;
      }) => Promise<{ workspaceCustomFlatApplication: never }>;
    }>(
      'ApplicationService',
    ).findWorkspaceTwentyStandardAndCustomApplicationOrThrow({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
    });

    // As when an agent answers a client: the run then belongs to the agent's application
    const captureSandboxToken = async () =>
      (await captureCodeInterpreterSandboxToken({
        authContext: {
          ...(await resolveQueuedAuthContext()),
          application: workspaceCustomFlatApplication,
        },
      }))!;

    await setLimit();

    const limitedSandboxToken = await captureSandboxToken();

    expect(await canReadCompany(limitedSandboxToken)).toBe(true);
    expect((await createCompany(limitedSandboxToken)).errors).toBeDefined();

    await setLimit(FULL_ACCESS);

    expect((await createCompany(limitedSandboxToken)).errors).toBeUndefined();
    expect((await resolveQueuedAuthContext()).limits).toBeUndefined();
  });

  it('is shown to every member', async () => {
    await setLimit();

    const { body } = await makeMetadataApiRequest(
      {
        query: gql`
          query CurrentWorkspace {
            currentWorkspace {
              installedApplications {
                id
                applicationRegistrationId
                oAuthClientRecordsLimit {
                  canReadAllRecords
                  canUpdateAllRecords
                }
              }
            }
          }
        `,
      },
      APPLE_JONY_MEMBER_ACCESS_TOKEN,
    );

    expect(body.data.currentWorkspace.installedApplications).toContainEqual({
      id: applicationId,
      // How the consent page finds the client it is asked about
      applicationRegistrationId: expect.any(String),
      oAuthClientRecordsLimit: {
        canReadAllRecords: true,
        canUpdateAllRecords: false,
      },
    });
  });

  it('is refused for an app that ships code', async () => {
    const application = await setupApplicationWithResources({
      name: 'Records limit marketplace app',
    });

    const { errors } = await saveOAuthClientRecordsLimit({
      applicationId: application.id,
      recordsPermissions: READ_ONLY,
      expectToFail: true,
    });

    expect(errors[0].message).toBe(
      `Application ${application.id} is not an OAuth client`,
    );

    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: application.universalIdentifier,
    });
  });

  it('stays in place when the feature is turned off', async () => {
    await setLimit();
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_APPLICATION_GRANT_EDIT_ENABLED,
      value: false,
      expectToFail: false,
    });

    try {
      await saveOAuthClientRecordsLimit({
        applicationId,
        recordsPermissions: FULL_ACCESS,
        expectToFail: true,
      });
      expect((await createCompany(adminClientToken)).errors).toBeDefined();
    } finally {
      await updateFeatureFlag({
        featureFlag: FeatureFlagKey.IS_APPLICATION_GRANT_EDIT_ENABLED,
        value: true,
        expectToFail: false,
      });
    }
  });

  it('goes away with the client', async () => {
    await setLimit();
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier,
    });

    expect(await findLimitingRole()).toBeUndefined();
  });
});
