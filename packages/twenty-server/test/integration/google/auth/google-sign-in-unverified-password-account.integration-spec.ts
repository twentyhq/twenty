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
import { expectSsoErrorRedirect } from 'test/integration/sso/utils/expect-sso-error-redirect.util';
import { getYcombinatorAdminAccessToken } from 'test/integration/sso/utils/get-ycombinator-admin-access-token.util';
import { setupHttpMock } from 'test/integration/utils/http-mock.util';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';
import { v4 as uuidv4 } from 'uuid';

import { SEED_YCOMBINATOR_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const VICTIM_EMAIL = `google-victim-${uuidv4()}@acme.test`;

describe('Google sign-in with an unverified password account', () => {
  setupHttpMock(
    ...googleTokenHandlers(),
    ...googleIdentityHandlers(VICTIM_EMAIL),
  );

  afterEach(async () => {
    await deleteWorkspaceInvitationsByEmail({
      email: VICTIM_EMAIL,
      workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
    });
    await deleteUserByEmail(VICTIM_EMAIL);
  });

  it('refuses to accept an invitation and leaves the password account unverified', async () => {
    await signUp({
      input: { email: VICTIM_EMAIL, password: 'Password123!' },
      expectToFail: false,
    });

    await sendInvitations({
      input: { emails: [VICTIM_EMAIL] },
      expectToFail: false,
      token: await getYcombinatorAdminAccessToken(),
    });

    const response = await request(`http://localhost:${APP_PORT}`)
      .get('/auth/google/redirect')
      .query({
        code: 'mock-authorization-code',
        state: JSON.stringify({ workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID }),
      });

    const location = response.headers.location;

    assertIsDefinedOrThrow(location);

    expectSsoErrorRedirect({
      redirectUrl: new URL(location),
      workspaceSubdomain: 'yc',
      errorMessage: /An unverified account already exists for this email/,
    });
    expect(await getUserIsEmailVerified(VICTIM_EMAIL)).toBe(false);
    expect(
      await countUserWorkspaceMemberships({
        email: VICTIM_EMAIL,
        workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
      }),
    ).toBe(0);
  });
});
