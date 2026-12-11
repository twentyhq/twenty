import { deleteUser } from 'test/integration/graphql/utils/delete-user.util';
import { getAuthTokensFromLoginToken } from 'test/integration/graphql/utils/get-auth-tokens-from-login-token.util';
import {
  deleteWorkspaceInvitationsByEmail,
  seedWorkspaceInvitation,
} from 'test/integration/graphql/utils/seed-workspace-invitation.util';
import { setEmailVerificationRequired } from 'test/integration/graphql/utils/set-email-verification-required.util';
import { signUpInWorkspaceOperationFactory } from 'test/integration/graphql/utils/sign-up-in-workspace-operation-factory.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';

import { AppTokenType } from 'src/engine/core-modules/app-token/app-token.entity';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const ONE_HOUR_IN_MS = 60 * 60 * 1000;

describe('signUpInWorkspace with a valid personal invitation (integration)', () => {
  const email = `valid-invite-signup-${Date.now()}@example.com`;
  const token = `valid-invite-signup-token-${Date.now()}`;

  let accessToken: string | undefined;

  beforeAll(async () => {
    await setEmailVerificationRequired(true);

    await seedWorkspaceInvitation({
      email,
      value: token,
      expiresAt: new Date(Date.now() + ONE_HOUR_IN_MS),
    });
  });

  afterAll(async () => {
    if (accessToken) {
      await deleteUser({ accessToken, expectToFail: false });
    }

    await deleteWorkspaceInvitationsByEmail({ email });
    await setEmailVerificationRequired(false);
  });

  it('grants access without an email verification when the personal invitation is still valid', async () => {
    const response = await makeMetadataApiRequest(
      signUpInWorkspaceOperationFactory({
        email,
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        workspacePersonalInviteToken: token,
      }),
      undefined,
    );

    expect(response.body.errors).toBeUndefined();

    const signUpPayload = response.body.data.signUpInWorkspace;

    expect(signUpPayload.workspace.id).toBe(SEED_APPLE_WORKSPACE_ID);
    expect(signUpPayload.loginToken.token).toBeDefined();
    expect(signUpPayload.isEmailVerified).toBe(true);

    const emailVerificationTokens = await testDataSource.query(
      `SELECT "appToken".id FROM core."appToken" "appToken"
       JOIN core."user" "user" ON "user".id = "appToken"."userId"
       WHERE "user".email = $1 AND "appToken".type = $2`,
      [email, AppTokenType.EmailVerificationToken],
    );

    expect(emailVerificationTokens).toHaveLength(0);

    const {
      data: { getAuthTokensFromLoginToken: authTokensData },
    } = await getAuthTokensFromLoginToken({
      loginToken: signUpPayload.loginToken.token,
      origin:
        signUpPayload.workspace.workspaceUrls?.subdomainUrl ??
        'http://localhost:3001',
      expectToFail: false,
    });

    accessToken = authTokensData.tokens.accessOrWorkspaceAgnosticToken.token;

    expect(accessToken).toBeDefined();
  });
});
