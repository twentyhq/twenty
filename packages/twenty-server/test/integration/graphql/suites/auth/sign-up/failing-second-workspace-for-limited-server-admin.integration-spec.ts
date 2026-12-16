import { randomUUID } from 'crypto';

import { buildAppleWorkspaceOrigin } from 'test/integration/graphql/utils/build-apple-workspace-origin.util';
import { getLoginTokenFromCredentials } from 'test/integration/graphql/utils/get-login-token-from-credentials.util';
import {
  deleteWorkspaceInvitationsByEmail,
  seedWorkspaceInvitation,
} from 'test/integration/graphql/utils/seed-workspace-invitation.util';
import { signUpInNewWorkspace } from 'test/integration/graphql/utils/sign-up-in-new-workspace.util';
import { signUp } from 'test/integration/graphql/utils/sign-up.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { mockConfigVariables } from 'test/integration/utils/mock-config-variables.util';

import {
  type BaseGraphQLError,
  ErrorCode,
} from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';

const PASSWORD = 'Test123!@#';
const ONE_HOUR_MS = 60 * 60 * 1000;

const expectSecondWorkspaceRefused = (errors: BaseGraphQLError[]) => {
  expect(errors).toHaveLength(1);
  expect(errors[0].extensions.code).toBe(ErrorCode.FORBIDDEN);
  expect(errors[0].message).toBe(
    'Accounts with admin panel or impersonation access can only belong to one workspace on this server',
  );
};

describe('Second workspace for a server admin limited to one workspace (integration)', () => {
  const email = `limited-server-admin-${randomUUID()}@example.com`;
  let accessToken: string;
  let firstWorkspaceId: string;

  const countUserWorkspaces = () =>
    getCoreRepository<UserWorkspaceEntity>(UserWorkspaceEntity).countBy({
      user: { email },
    });

  beforeAll(async () => {
    mockConfigVariables({ IS_SERVER_ADMIN_LIMITED_TO_ONE_WORKSPACE: true });

    const { data: signUpData } = await signUp({
      input: { email, password: PASSWORD },
      expectToFail: false,
    });

    accessToken = signUpData.signUp.tokens.accessOrWorkspaceAgnosticToken.token;

    await testDataSource.query(
      'UPDATE core."user" SET "isEmailVerified" = true, "canAccessFullAdminPanel" = true WHERE email = $1',
      [email],
    );

    const { data: firstWorkspaceData } = await signUpInNewWorkspace({
      accessToken,
      expectToFail: false,
    });

    firstWorkspaceId = firstWorkspaceData.signUpInNewWorkspace.workspace.id;
  });

  afterAll(async () => {
    jest.restoreAllMocks();

    await deleteWorkspaceInvitationsByEmail({ email });
    await testDataSource.query('DELETE FROM core."workspace" WHERE id = $1', [
      firstWorkspaceId,
    ]);
    await testDataSource.query('DELETE FROM core."user" WHERE email = $1', [
      email,
    ]);
  });

  it('should refuse to create another workspace', async () => {
    const { errors } = await signUpInNewWorkspace({
      accessToken,
      expectToFail: true,
    });

    expectSecondWorkspaceRefused(errors);
    expect(await countUserWorkspaces()).toBe(1);
  });

  it('should refuse to join another workspace through an invitation', async () => {
    await seedWorkspaceInvitation({
      email,
      value: randomUUID(),
      expiresAt: new Date(Date.now() + ONE_HOUR_MS),
    });

    const { errors } = await getLoginTokenFromCredentials({
      input: { email, password: PASSWORD, origin: buildAppleWorkspaceOrigin() },
      expectToFail: true,
    });

    expectSecondWorkspaceRefused(errors);
    expect(await countUserWorkspaces()).toBe(1);
  });
});
