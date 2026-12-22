import request from 'supertest';
import { googleIdentityHandlers } from 'test/integration/google/mocks/google-identity-handlers.util';
import { googleTokenHandlers } from 'test/integration/google/mocks/google-token-handlers.util';
import { deleteWorkspaceInvitationsByEmail } from 'test/integration/graphql/utils/seed-workspace-invitation.util';
import { signUp } from 'test/integration/graphql/utils/sign-up.util';
import { sendInvitations } from 'test/integration/graphql/suites/user-session/utils/send-invitations.util';
import {
  countUserWorkspaceMemberships,
  deleteUserByEmail,
  getUserIsEmailVerified,
} from 'test/integration/saml-callback/utils/account-state-sql.util';
import { getYcombinatorAdminAccessToken } from 'test/integration/sso/utils/get-ycombinator-admin-access-token.util';
import { setupHttpMock } from 'test/integration/utils/http-mock.util';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';
import { v4 as uuidv4 } from 'uuid';

import { UserSessionRevokedReason } from 'src/engine/core-modules/user-session/types/user-session-revoked-reason.type';
import { SEED_YCOMBINATOR_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const EMAIL = `google-unverified-password-${uuidv4()}@acme.test`;

const findPasswordHash = async (): Promise<string | null> => {
  const [{ passwordHash }] = await global.testDataSource.query(
    `SELECT "passwordHash" FROM core."user" WHERE email = $1`,
    [EMAIL],
  );

  return passwordHash;
};

const findSessionRevokedReasons = async (): Promise<(string | null)[]> => {
  const sessions: { revokedReason: string | null }[] =
    await global.testDataSource.query(
      `SELECT "userSession"."revokedReason" FROM core."userSession" "userSession"
       JOIN core."user" "user" ON "user".id = "userSession"."userId"
       WHERE "user".email = $1`,
      [EMAIL],
    );

  return sessions.map(({ revokedReason }) => revokedReason);
};

const completeGoogleSignIn = async (state: Record<string, string>) => {
  const response = await request(`http://localhost:${APP_PORT}`)
    .get('/auth/google/redirect')
    .query({
      code: 'mock-authorization-code',
      state: JSON.stringify(state),
    });

  const location = response.headers.location;

  assertIsDefinedOrThrow(location);

  return location;
};

const signUpWithPassword = async () => {
  await signUp({
    input: { email: EMAIL, password: 'Password123!' },
    expectToFail: false,
  });

  expect(await findPasswordHash()).not.toBeNull();
  expect(await getUserIsEmailVerified(EMAIL)).toBe(false);
  expect(await findSessionRevokedReasons()).not.toHaveLength(0);
};

const expectPasswordClearedAndSessionsRevoked = async () => {
  expect(await findPasswordHash()).toBeNull();
  expect(await getUserIsEmailVerified(EMAIL)).toBe(true);
  expect(await findSessionRevokedReasons()).toEqual(
    expect.arrayContaining([UserSessionRevokedReason.EmailVerified]),
  );
};

describe('Google sign-in onto an unverified password account', () => {
  setupHttpMock(
    ...googleTokenHandlers(),
    ...googleIdentityHandlers({ handle: EMAIL }),
  );

  afterEach(async () => {
    await deleteWorkspaceInvitationsByEmail({
      email: EMAIL,
      workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
    });
    await deleteUserByEmail(EMAIL);
  });

  it('signs in from the default domain, clearing the unverified password', async () => {
    await signUpWithPassword();

    const location = await completeGoogleSignIn({});

    expect(location).toContain('ssoExchangeToken=');
    await expectPasswordClearedAndSessionsRevoked();
  });

  it('accepts an invitation, clearing the unverified password', async () => {
    await signUpWithPassword();

    await sendInvitations({
      input: { emails: [EMAIL] },
      expectToFail: false,
      token: await getYcombinatorAdminAccessToken(),
    });

    const location = await completeGoogleSignIn({
      workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
    });

    expect(location).toContain('loginToken=');
    await expectPasswordClearedAndSessionsRevoked();
    expect(
      await countUserWorkspaceMemberships({
        email: EMAIL,
        workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
      }),
    ).toBe(1);
  });
});
