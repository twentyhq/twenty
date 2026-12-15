import { randomUUID } from 'crypto';

import { activateWorkspace } from 'test/integration/graphql/utils/activate-workspace.util';
import { getAuthTokensFromLoginToken } from 'test/integration/graphql/utils/get-auth-tokens-from-login-token.util';
import { signUpInNewWorkspace } from 'test/integration/graphql/utils/sign-up-in-new-workspace.util';
import { signUp } from 'test/integration/graphql/utils/sign-up.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';

import { type EnterprisePlanService } from 'src/engine/core-modules/enterprise/services/enterprise-plan.service';
import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { type WorkspaceService } from 'src/engine/core-modules/workspace/services/workspace.service';
import { type WorkspaceVersionService } from 'src/engine/workspace-manager/workspace-version/services/workspace-version.service';
import { MAX_WORKSPACES_WITHOUT_ENTERPRISE_KEY } from 'src/engine/core-modules/auth/constants/max-workspaces-without-organization-key.constant';
import { ADMIN_ROLE_UNIVERSAL_IDENTIFIER } from 'src/engine/metadata-modules/role/constants/admin-role-universal-identifier.constant';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const getWorkspaceActivationStatus = async (workspaceId: string) => {
  const [workspace] = await globalThis.testDataSource.query(
    `SELECT "activationStatus" FROM core."workspace" WHERE id = $1`,
    [workspaceId],
  );

  return workspace?.activationStatus;
};

const getWorkspaceCount = async () => {
  const [{ count }] = await globalThis.testDataSource.query(
    `SELECT count(*)::int AS count FROM core."workspace" WHERE "deletedAt" IS NULL`,
  );

  return count;
};

describe('Sign up on a pre-created workspace (integration)', () => {
  const email = `pre-created-${randomUUID()}@example.com`;
  let preCreatedWorkspaceId: string;
  let poolWorkspaceIds: string[];
  let configSpy: jest.SpyInstance;
  let refillSpy: jest.SpyInstance;

  beforeAll(async () => {
    jest.useRealTimers();

    // enough reserves to reach the no-enterprise-key quota, which reserves must not count against
    const poolSize = Math.max(
      1,
      MAX_WORKSPACES_WITHOUT_ENTERPRISE_KEY - (await getWorkspaceCount()),
    );

    const twentyConfigService = getAppProviderByClassName<TwentyConfigService>(
      'TwentyConfigService',
    );
    const originalGet = twentyConfigService.get.bind(twentyConfigService);

    configSpy = jest
      .spyOn(twentyConfigService, 'get')
      .mockImplementation(((key: Parameters<typeof originalGet>[0]) =>
        key === 'PRE_CREATED_WORKSPACE_POOL_SIZE'
          ? poolSize
          : originalGet(key)) as typeof twentyConfigService.get);

    await getAppProviderByClassName<WorkspaceService>(
      'WorkspaceService',
    ).refillPreCreatedWorkspacePool();

    // the refill job runs in this process and would outlive the test's pool size
    refillSpy = jest
      .spyOn(
        getAppProviderByClassName<WorkspaceService>('WorkspaceService'),
        'refillPreCreatedWorkspacePool',
      )
      .mockResolvedValue();

    const preCreatedWorkspaces = await globalThis.testDataSource.query(
      `SELECT id FROM core."workspace" WHERE "activationStatus" = $1 ORDER BY "createdAt"`,
      [WorkspaceActivationStatus.PRE_CREATED],
    );

    expect(preCreatedWorkspaces).toHaveLength(poolSize);

    poolWorkspaceIds = preCreatedWorkspaces.map(
      (workspace: { id: string }) => workspace.id,
    );
    preCreatedWorkspaceId = poolWorkspaceIds[0];
  }, 120000);

  afterAll(async () => {
    configSpy.mockRestore();
    refillSpy.mockRestore();

    for (const workspaceId of poolWorkspaceIds) {
      await getAppProviderByClassName<WorkspaceService>(
        'WorkspaceService',
      ).deleteWorkspace(workspaceId);
    }
    await globalThis.testDataSource.query(
      `DELETE FROM core."user" WHERE email = $1`,
      [email],
    );

    jest.useFakeTimers();
  }, 120000);

  it('should run upgrades on the pre-created workspace before user workspaces', async () => {
    const provisionedWorkspaceIds =
      await getAppProviderByClassName<WorkspaceVersionService>(
        'WorkspaceVersionService',
      ).getProvisionedWorkspaceIds();

    expect(provisionedWorkspaceIds.indexOf(preCreatedWorkspaceId)).toBeLessThan(
      provisionedWorkspaceIds.indexOf(SEED_APPLE_WORKSPACE_ID),
    );
  });

  it('should hand the pre-created workspace to the new user without an enterprise key and activate it', async () => {
    expect(await getWorkspaceCount()).toBeGreaterThanOrEqual(
      MAX_WORKSPACES_WITHOUT_ENTERPRISE_KEY,
    );

    const enterprisePlanSpy = jest
      .spyOn(
        getAppProviderByClassName<EnterprisePlanService>(
          'EnterprisePlanService',
        ),
        'isValid',
      )
      .mockReturnValue(false);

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

    enterprisePlanSpy.mockRestore();

    expect(newWorkspace.workspace.id).toBe(preCreatedWorkspaceId);
    expect(await getWorkspaceActivationStatus(preCreatedWorkspaceId)).toBe(
      WorkspaceActivationStatus.CLAIMED,
    );

    const provisionedWorkspaceIds =
      await getAppProviderByClassName<WorkspaceVersionService>(
        'WorkspaceVersionService',
      ).getProvisionedWorkspaceIds();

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

    const roles = await globalThis.testDataSource.query(
      `SELECT "role"."universalIdentifier" FROM core."roleTarget" "roleTarget"
       JOIN core."role" "role" ON "role".id = "roleTarget"."roleId"
       JOIN core."userWorkspace" "userWorkspace" ON "userWorkspace".id = "roleTarget"."userWorkspaceId"
       JOIN core."user" "user" ON "user".id = "userWorkspace"."userId"
       WHERE "roleTarget"."workspaceId" = $1 AND "user".email = $2`,
      [preCreatedWorkspaceId, email],
    );

    expect(roles).toContainEqual({
      universalIdentifier: ADMIN_ROLE_UNIVERSAL_IDENTIFIER,
    });

    const workspaceMembers = await globalThis.testDataSource.query(
      `SELECT 1 FROM "${getWorkspaceSchemaName(preCreatedWorkspaceId)}"."workspaceMember" WHERE "userEmail" = $1`,
      [email],
    );

    expect(workspaceMembers).toHaveLength(1);

    const unownedOpportunities = await globalThis.testDataSource.query(
      `SELECT 1 FROM "${getWorkspaceSchemaName(preCreatedWorkspaceId)}"."opportunity" WHERE "ownerId" IS NULL`,
    );

    expect(unownedOpportunities).toHaveLength(0);
  });
});
