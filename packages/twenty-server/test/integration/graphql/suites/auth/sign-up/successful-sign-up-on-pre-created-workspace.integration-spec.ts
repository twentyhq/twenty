import { randomUUID } from 'crypto';

import { activateWorkspace } from 'test/integration/graphql/utils/activate-workspace.util';
import { getAuthTokensFromLoginToken } from 'test/integration/graphql/utils/get-auth-tokens-from-login-token.util';
import { signUpInNewWorkspace } from 'test/integration/graphql/utils/sign-up-in-new-workspace.util';
import { signUp } from 'test/integration/graphql/utils/sign-up.util';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';

import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';

const getWorkspaceActivationStatus = async (workspaceId: string) => {
  const [workspace] = await globalThis.testDataSource.query(
    `SELECT "activationStatus" FROM core."workspace" WHERE id = $1`,
    [workspaceId],
  );

  return workspace?.activationStatus;
};

describe('Sign up on a pre-created workspace (integration)', () => {
  const email = `pre-created-${randomUUID()}@example.com`;
  let preCreatedWorkspaceId: string;

  beforeAll(async () => {
    jest.useRealTimers();

    const twentyConfigService = global.workflowTestServices.twentyConfig;
    const originalGet = twentyConfigService.get.bind(twentyConfigService);

    const configSpy = jest
      .spyOn(twentyConfigService, 'get')
      .mockImplementation(((key: Parameters<typeof originalGet>[0]) =>
        key === 'PRE_CREATED_WORKSPACE_POOL_SIZE'
          ? 1
          : originalGet(key)) as typeof twentyConfigService.get);

    await global.workflowTestServices.workspace.refillPreCreatedWorkspacePool();

    configSpy.mockRestore();

    const preCreatedWorkspaces = await globalThis.testDataSource.query(
      `SELECT id FROM core."workspace" WHERE "activationStatus" = $1`,
      [WorkspaceActivationStatus.PRE_CREATED],
    );

    expect(preCreatedWorkspaces).toHaveLength(1);

    preCreatedWorkspaceId = preCreatedWorkspaces[0].id;
  }, 120000);

  afterAll(async () => {
    await global.workflowTestServices.workspace.deleteWorkspace(
      preCreatedWorkspaceId,
    );
    await globalThis.testDataSource.query(
      `DELETE FROM core."user" WHERE email = $1`,
      [email],
    );

    jest.useFakeTimers();
  }, 120000);

  it('should run upgrades on the pre-created workspace before user workspaces', async () => {
    const provisionedWorkspaceIds =
      await global.workflowTestServices.workspaceVersion.getProvisionedWorkspaceIds();

    expect(provisionedWorkspaceIds[0]).toBe(preCreatedWorkspaceId);
  });

  it('should hand the pre-created workspace to the new user and activate it', async () => {
    const { data: signUpData } = await signUp({
      input: { email, password: 'Test123!@#' },
      expectToFail: false,
    });

    await globalThis.testDataSource.query(
      'UPDATE core."user" SET "isEmailVerified" = true WHERE email = $1',
      [email],
    );

    const {
      data: { signUpInNewWorkspace: newWorkspace },
    } = await signUpInNewWorkspace({
      accessToken:
        signUpData.signUp.tokens.accessOrWorkspaceAgnosticToken.token,
      displayName: 'Pooled',
      expectToFail: false,
    });

    expect(newWorkspace.workspace.id).toBe(preCreatedWorkspaceId);
    expect(await getWorkspaceActivationStatus(preCreatedWorkspaceId)).toBe(
      WorkspaceActivationStatus.PENDING_CREATION,
    );

    const provisionedWorkspaceIds =
      await global.workflowTestServices.workspaceVersion.getProvisionedWorkspaceIds();

    expect(provisionedWorkspaceIds).toContain(preCreatedWorkspaceId);

    const {
      data: { getAuthTokensFromLoginToken: authTokens },
    } = await getAuthTokensFromLoginToken({
      origin: newWorkspace.workspace.workspaceUrls.subdomainUrl,
      loginToken: newWorkspace.loginToken.token,
      expectToFail: false,
    });

    const {
      data: { activateWorkspace: activatedWorkspace },
    } = await activateWorkspace({
      accessToken: authTokens.tokens.accessOrWorkspaceAgnosticToken.token,
      expectToFail: false,
    });

    expect(activatedWorkspace.displayName).toBe('Pooled');
    expect([
      WorkspaceActivationStatus.ACTIVE,
      WorkspaceActivationStatus.CREATED,
    ]).toContain(activatedWorkspace.activationStatus);

    const adminRoleTargets = await globalThis.testDataSource.query(
      `SELECT 1 FROM core."roleTarget" "roleTarget"
       JOIN core."userWorkspace" "userWorkspace" ON "userWorkspace".id = "roleTarget"."userWorkspaceId"
       JOIN core."user" "user" ON "user".id = "userWorkspace"."userId"
       WHERE "roleTarget"."workspaceId" = $1 AND "user".email = $2`,
      [preCreatedWorkspaceId, email],
    );

    expect(adminRoleTargets).toHaveLength(1);

    const workspaceMembers = await globalThis.testDataSource.query(
      `SELECT 1 FROM "${getWorkspaceSchemaName(preCreatedWorkspaceId)}"."workspaceMember" WHERE "userEmail" = $1`,
      [email],
    );

    expect(workspaceMembers).toHaveLength(1);
  });
});
