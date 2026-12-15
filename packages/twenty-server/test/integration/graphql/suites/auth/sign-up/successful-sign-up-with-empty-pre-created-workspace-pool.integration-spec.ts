import { randomUUID } from 'crypto';

import { activateWorkspace } from 'test/integration/graphql/utils/activate-workspace.util';
import { getAuthTokensFromLoginToken } from 'test/integration/graphql/utils/get-auth-tokens-from-login-token.util';
import { signUpInNewWorkspace } from 'test/integration/graphql/utils/sign-up-in-new-workspace.util';
import { signUp } from 'test/integration/graphql/utils/sign-up.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';

import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { type WorkspaceService } from 'src/engine/core-modules/workspace/services/workspace.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';

type WorkspaceFingerprint = Awaited<ReturnType<typeof getWorkspaceFingerprint>>;

const queryWorkspace = async (workspaceId: string) => {
  const [workspace] = await globalThis.testDataSource.query(
    `SELECT "activationStatus", "defaultRoleId" IS NOT NULL AS "hasDefaultRole" FROM core."workspace" WHERE id = $1`,
    [workspaceId],
  );

  return workspace;
};

const countRows = async ({
  workspaceId,
  sql,
}: {
  workspaceId: string;
  sql: string;
}) => {
  const [{ count }] = await globalThis.testDataSource.query(
    sql.replace('$schema', `"${getWorkspaceSchemaName(workspaceId)}"`),
  );

  return count;
};

const getWorkspaceFingerprint = async ({
  workspaceId,
  email,
}: {
  workspaceId: string;
  email: string;
}) => {
  const creatorRoles = await globalThis.testDataSource.query(
    `SELECT regexp_replace("role"."label", ' of .*$', '') AS "role" FROM core."roleTarget" "roleTarget"
     JOIN core."role" "role" ON "role".id = "roleTarget"."roleId"
     JOIN core."userWorkspace" "userWorkspace" ON "userWorkspace".id = "roleTarget"."userWorkspaceId"
     JOIN core."user" "user" ON "user".id = "userWorkspace"."userId"
     WHERE "roleTarget"."workspaceId" = $1 AND "user".email = $2
     ORDER BY 1`,
    [workspaceId, email],
  );

  const featureFlags = await globalThis.testDataSource.query(
    `SELECT key, value FROM core."featureFlag" WHERE "workspaceId" = $1 ORDER BY key`,
    [workspaceId],
  );

  const [{ hasUpgradeCursor }] = await globalThis.testDataSource.query(
    `SELECT EXISTS (SELECT 1 FROM core."upgradeMigration" WHERE "workspaceId" = $1) AS "hasUpgradeCursor"`,
    [workspaceId],
  );

  return {
    workspace: await queryWorkspace(workspaceId),
    creatorRoles,
    featureFlags,
    hasUpgradeCursor,
    workspaceMemberCount: await countRows({
      workspaceId,
      sql: `SELECT count(*)::int AS count FROM $schema."workspaceMember"`,
    }),
    companyCount: await countRows({
      workspaceId,
      sql: `SELECT count(*)::int AS count FROM $schema."company"`,
    }),
    personCount: await countRows({
      workspaceId,
      sql: `SELECT count(*)::int AS count FROM $schema."person"`,
    }),
    opportunityCount: await countRows({
      workspaceId,
      sql: `SELECT count(*)::int AS count FROM $schema."opportunity"`,
    }),
    unownedOpportunityCount: await countRows({
      workspaceId,
      sql: `SELECT count(*)::int AS count FROM $schema."opportunity" WHERE "ownerId" IS NULL`,
    }),
  };
};

describe('Sign up with an empty pre-created workspace pool (integration)', () => {
  const twentyConfigService = () =>
    getAppProviderByClassName<TwentyConfigService>('TwentyConfigService');
  const emails: string[] = [];
  const workspaceIds: string[] = [];

  const signUpAndActivate = async (poolSize: number) => {
    const originalGet = twentyConfigService().get.bind(twentyConfigService());
    const configSpy = jest
      .spyOn(twentyConfigService(), 'get')
      .mockImplementation(((key: Parameters<typeof originalGet>[0]) =>
        key === 'PRE_CREATED_WORKSPACE_POOL_SIZE'
          ? poolSize
          : originalGet(key)) as typeof originalGet);

    const email = `empty-pool-${randomUUID()}@example.com`;

    emails.push(email);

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
      displayName: 'Fallback',
      expectToFail: false,
    });

    const workspaceId: string = newWorkspace.workspace.id;

    workspaceIds.push(workspaceId);

    const workspaceAfterSignUp = await queryWorkspace(workspaceId);

    const {
      data: { getAuthTokensFromLoginToken: authTokens },
    } = await getAuthTokensFromLoginToken({
      origin: newWorkspace.workspace.workspaceUrls.subdomainUrl,
      loginToken: newWorkspace.loginToken.token,
      expectToFail: false,
    });

    await activateWorkspace({
      accessToken: authTokens.tokens.accessOrWorkspaceAgnosticToken.token,
      expectToFail: false,
    });

    configSpy.mockRestore();

    return {
      workspaceAfterSignUp,
      fingerprint: await getWorkspaceFingerprint({ workspaceId, email }),
    };
  };

  let setAsideWorkspaceIds: string[] = [];
  let refillSpy: jest.SpyInstance;

  // reserves left by other suites would be claimed, so they sit out as SUSPENDED until the end
  beforeAll(async () => {
    jest.useRealTimers();

    const [setAsideWorkspaces] = await globalThis.testDataSource.query(
      `UPDATE core."workspace" SET "activationStatus" = $1 WHERE "activationStatus" = $2 RETURNING id`,
      [
        WorkspaceActivationStatus.SUSPENDED,
        WorkspaceActivationStatus.PRE_CREATED,
      ],
    );

    setAsideWorkspaceIds = setAsideWorkspaces.map(
      (workspace: { id: string }) => workspace.id,
    );

    // the refill job runs in this process and would outlive the test's pool size
    refillSpy = jest
      .spyOn(
        getAppProviderByClassName<WorkspaceService>('WorkspaceService'),
        'refillPreCreatedWorkspacePool',
      )
      .mockResolvedValue();
  });

  afterAll(async () => {
    refillSpy.mockRestore();

    await globalThis.testDataSource.query(
      `UPDATE core."workspace" SET "activationStatus" = $1 WHERE id = ANY($2)`,
      [WorkspaceActivationStatus.PRE_CREATED, setAsideWorkspaceIds],
    );

    for (const workspaceId of workspaceIds) {
      await getAppProviderByClassName<WorkspaceService>(
        'WorkspaceService',
      ).deleteWorkspace(workspaceId);
    }
    await globalThis.testDataSource.query(
      `DELETE FROM core."user" WHERE email = ANY($1)`,
      [emails],
    );

    jest.useFakeTimers();
  }, 120000);

  it('should create and activate the workspace exactly as with the pool disabled', async () => {
    const [{ count: preCreatedWorkspaceCount }] =
      await globalThis.testDataSource.query(
        `SELECT count(*)::int AS count FROM core."workspace" WHERE "activationStatus" = $1`,
        [WorkspaceActivationStatus.PRE_CREATED],
      );

    expect(preCreatedWorkspaceCount).toBe(0);

    const withPoolDisabled = await signUpAndActivate(0);
    const withEmptyPool = await signUpAndActivate(3);

    expect(withEmptyPool.workspaceAfterSignUp).toEqual({
      activationStatus: WorkspaceActivationStatus.PENDING_CREATION,
      hasDefaultRole: false,
    });
    expect(withEmptyPool.workspaceAfterSignUp).toEqual(
      withPoolDisabled.workspaceAfterSignUp,
    );

    expect(withEmptyPool.fingerprint).toEqual<WorkspaceFingerprint>(
      withPoolDisabled.fingerprint,
    );
    expect(withEmptyPool.fingerprint.workspaceMemberCount).toBe(1);
    expect(withEmptyPool.fingerprint.unownedOpportunityCount).toBe(0);
    expect(withEmptyPool.fingerprint.hasUpgradeCursor).toBe(true);
  }, 120000);
});
