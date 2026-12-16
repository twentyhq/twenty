import { randomUUID } from 'node:crypto';

import { buildAppleWorkspaceOrigin } from 'test/integration/graphql/utils/build-apple-workspace-origin.util';
import { countAppleWorkspaceMemberships } from 'test/integration/graphql/utils/count-apple-workspace-memberships.util';
import { countEmailVerificationTokens } from 'test/integration/graphql/utils/count-email-verification-tokens.util';
import { deleteUser } from 'test/integration/graphql/utils/delete-user.util';
import { getAuthTokensFromLoginToken } from 'test/integration/graphql/utils/get-auth-tokens-from-login-token.util';
import { seedEmailVerificationToken } from 'test/integration/graphql/utils/seed-email-verification-token.util';
import {
  deleteWorkspaceInvitationsByEmail,
  findWorkspaceInvitationsByEmail,
  seedWorkspaceInvitation,
} from 'test/integration/graphql/utils/seed-workspace-invitation.util';
import { setEmailVerificationRequired } from 'test/integration/graphql/utils/set-email-verification-required.util';
import { signUpInWorkspace } from 'test/integration/graphql/utils/sign-up-in-workspace.util';
import { verifyEmailAndGetLoginTokenOperationFactory } from 'test/integration/graphql/utils/verify-email-and-get-login-token-operation-factory.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { isDefined } from 'twenty-shared/utils';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const PASSWORD = 'Pending-invitation-1';
const ONE_HOUR_IN_MS = 60 * 60 * 1000;

describe('Signing up in a workspace with the address of a pending invitation should join once the email is verified', () => {
  let invitedEmail: string;
  let createdUserAccessToken: string | undefined;

  beforeAll(() => setEmailVerificationRequired(true));

  afterAll(() => setEmailVerificationRequired(false));

  beforeEach(async () => {
    invitedEmail = `pending-invitation-${randomUUID()}@example.com`;

    await seedWorkspaceInvitation({
      email: invitedEmail,
      value: `pending-invitation-token-${randomUUID()}`,
      expiresAt: new Date(Date.now() + ONE_HOUR_IN_MS),
    });
  });

  afterEach(async () => {
    if (isDefined(createdUserAccessToken)) {
      await deleteUser({
        accessToken: createdUserAccessToken,
        expectToFail: false,
      });

      createdUserAccessToken = undefined;
    }

    await deleteWorkspaceInvitationsByEmail({ email: invitedEmail });
  });

  it.each([
    {
      title: 'without an invitation token',
      workspacePersonalInviteToken: undefined,
    },
    {
      title: 'with an invitation token that is no longer valid',
      workspacePersonalInviteToken: 'replaced-invitation-token',
    },
  ])('$title', async ({ workspacePersonalInviteToken }) => {
    const { data, errors } = await signUpInWorkspace({
      input: {
        email: invitedEmail,
        password: PASSWORD,
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        workspacePersonalInviteToken,
      },
      expectToFail: false,
    });

    expect(errors).toBeUndefined();
    expect(data.signUpInWorkspace.isEmailVerified).toBe(false);
    expect(await countAppleWorkspaceMemberships(invitedEmail)).toBe(0);
    expect(
      await findWorkspaceInvitationsByEmail({ email: invitedEmail }),
    ).toHaveLength(1);
    expect(await countEmailVerificationTokens(invitedEmail)).toBe(1);

    const { errors: unverifiedLoginErrors } = await getAuthTokensFromLoginToken(
      {
        loginToken: data.signUpInWorkspace.loginToken.token,
        origin: buildAppleWorkspaceOrigin(),
        expectToFail: true,
      },
    );

    expect(unverifiedLoginErrors[0].extensions.subCode).toBe(
      'EMAIL_NOT_VERIFIED',
    );

    const verifyResponse = await makeMetadataApiRequest(
      verifyEmailAndGetLoginTokenOperationFactory({
        email: invitedEmail,
        emailVerificationToken: await seedEmailVerificationToken(invitedEmail),
        origin: buildAppleWorkspaceOrigin(),
      }),
      null,
    );

    expect(verifyResponse.body.errors).toBeUndefined();
    expect(await countAppleWorkspaceMemberships(invitedEmail)).toBe(1);
    expect(
      await findWorkspaceInvitationsByEmail({ email: invitedEmail }),
    ).toHaveLength(0);

    const { data: authTokensData } = await getAuthTokensFromLoginToken({
      loginToken:
        verifyResponse.body.data.verifyEmailAndGetLoginToken.loginToken.token,
      origin: buildAppleWorkspaceOrigin(),
      expectToFail: false,
    });

    createdUserAccessToken =
      authTokensData.getAuthTokensFromLoginToken.tokens
        .accessOrWorkspaceAgnosticToken.token;

    expect(createdUserAccessToken).toBeDefined();
  });
});
