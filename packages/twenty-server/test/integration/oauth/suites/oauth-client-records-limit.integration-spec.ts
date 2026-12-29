import { randomUUID } from 'node:crypto';

import gql from 'graphql-tag';
import { callMcpTool } from 'test/integration/graphql/suites/application-role-intersection/utils/call-mcp-tool.util';
import { captureCodeInterpreterSandboxToken } from 'test/integration/graphql/suites/user-session/utils/capture-code-interpreter-sandbox-token.util';
import {
  activateCoreWorkflowVersion,
  createCoreWorkflow,
  createCoreWorkflowVersionStep,
  deleteCoreWorkflows,
  updateCoreWorkflowVersionStep,
  updateCoreWorkflowVersionTrigger,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { runWorkflowThroughMcp } from 'test/integration/graphql/suites/workflow/utils/run-workflow-through-mcp.util';
import { waitForWorkflowCompletion } from 'test/integration/graphql/suites/workflow/utils/workflow-run-test.util';
import { createOneOperation } from 'test/integration/graphql/utils/create-one-operation.util';
import { findManyApplications } from 'test/integration/graphql/utils/find-many-applications.util';
import { findOneOperation } from 'test/integration/graphql/utils/find-one-operation.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationWithResources } from 'test/integration/metadata/suites/application/utils/setup-application-with-resources.util';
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
  registerOAuthClient,
} from 'test/integration/oauth/utils/connect-oauth-client.util';
import { saveOAuthClientRecordsLimit } from 'test/integration/oauth/utils/save-oauth-client-records-limit.util';
import { makeRestApiRequest } from 'test/integration/rest/utils/make-rest-api-request.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { buildRecordsPermissions } from 'twenty-shared/application';
import { DEFAULT_APP_ACCESS_TOKEN_NAME } from 'twenty-shared/application-runtime';
import { FeatureFlagKey } from 'twenty-shared/types';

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

  const countCompanies = async (name: string): Promise<number> => {
    const [{ count }] = await global.testDataSource.query(
      `SELECT COUNT(*)::int AS count
       FROM "${getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID)}"."company"
       WHERE name = $1`,
      [name],
    );

    return count;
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

  it('keeps the permissions that are not about records', async () => {
    await setLimit(buildRecordsPermissions(() => false));

    expect(await canReadCompany(adminClientToken)).toBe(false);

    const { data } = await findManyApplications({
      gqlFields: 'id',
      accessToken: adminClientToken,
      expectToFail: false,
    });

    expect(data.findManyApplications).toContainEqual({ id: applicationId });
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

  it('follows the client into the workflows it runs', async () => {
    const companyName = `${companyNamePrefix} workflow`;
    const { coreWorkflowId, coreWorkflowVersionId } = await createCoreWorkflow({
      name: companyName,
    });

    await updateCoreWorkflowVersionTrigger({
      coreWorkflowVersionId,
      trigger: {
        name: 'Trigger',
        type: 'MANUAL',
        settings: { outputSchema: {} },
        nextStepIds: [],
        position: { x: 0, y: 0 },
      },
    });

    const codeStep = await createCoreWorkflowVersionStep({
      coreWorkflowVersionId,
      stepType: 'CODE',
      parentStepId: 'trigger',
    });

    await updateCoreWorkflowVersionStep({
      coreWorkflowVersionId,
      step: {
        ...codeStep,
        settings: {
          ...codeStep.settings,
          input: {
            code: `export const main = async () => {
              const response = await fetch('http://localhost:${APP_PORT}/graphql', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: 'Bearer ' + process.env.${DEFAULT_APP_ACCESS_TOKEN_NAME},
                },
                body: JSON.stringify({
                  query: 'mutation { createCompany(data: { name: "${companyName}" }) { id } }',
                }),
              });

              return response.json();
            };`,
            logicFunctionInput: {},
          },
        },
      },
    });
    await activateCoreWorkflowVersion({ coreWorkflowVersionId });

    const runWorkflow = async () => {
      const output = await runWorkflowThroughMcp({
        coreWorkflowVersionId,
        token: adminClientToken,
      });

      return waitForWorkflowCompletion(output.result!.workflowRunId);
    };

    try {
      await setLimit();
      expect((await runWorkflow())?.status).toBe('COMPLETED');
      expect(await countCompanies(companyName)).toBe(0);

      await setLimit(FULL_ACCESS);
      expect((await runWorkflow())?.status).toBe('COMPLETED');
      expect(await countCompanies(companyName)).toBe(1);
    } finally {
      await deleteCoreWorkflows({ coreWorkflowIds: [coreWorkflowId] });
    }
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
