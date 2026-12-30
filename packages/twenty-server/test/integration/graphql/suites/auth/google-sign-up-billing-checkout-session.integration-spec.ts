import { googleIdentityHandlers } from 'test/integration/google/mocks/google-identity-handlers.util';
import { googleTokenHandlers } from 'test/integration/google/mocks/google-token-handlers.util';
import { completeSocialSignIn } from 'test/integration/graphql/utils/complete-social-sign-in.util';
import { deleteWorkspaceInvitationsByEmail } from 'test/integration/graphql/utils/seed-workspace-invitation.util';
import { sendInvitations } from 'test/integration/graphql/suites/user-session/utils/send-invitations.util';
import { deleteUserByEmail } from 'test/integration/saml-callback/utils/account-state-sql.util';
import { getYcombinatorAdminAccessToken } from 'test/integration/sso/utils/get-ycombinator-admin-access-token.util';
import { setupHttpMock } from 'test/integration/utils/http-mock.util';
import { BILLING_CHECKOUT_SESSION_QUERY_PARAM } from 'twenty-shared/constants';
import { AppPath } from 'twenty-shared/types';
import { v4 as uuidv4 } from 'uuid';

import { SEED_YCOMBINATOR_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const EMAIL = `google-checkout-${uuidv4()}@acme.test`;

const BILLING_CHECKOUT_SESSION = JSON.stringify({
  plan: 'ORGANIZATION_V2',
  interval: 'Month',
  requirePaymentMethod: true,
});

describe('Google sign-up with a plan picked before signing up', () => {
  setupHttpMock(...googleTokenHandlers(), ...googleIdentityHandlers(EMAIL));

  afterEach(async () => {
    await deleteWorkspaceInvitationsByEmail({
      email: EMAIL,
      workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
    });
    await deleteUserByEmail(EMAIL);
  });

  it('keeps the plan when the user has no workspace yet', async () => {
    const location = new URL(
      await completeSocialSignIn({
        provider: 'google',
        state: { billingCheckoutSessionState: BILLING_CHECKOUT_SESSION },
      }),
    );

    expect(location.hash).toContain('ssoExchangeToken=');
    expect(
      location.searchParams.get(BILLING_CHECKOUT_SESSION_QUERY_PARAM),
    ).toBe(BILLING_CHECKOUT_SESSION);
  });

  it('keeps the plan when the user joins a workspace', async () => {
    await sendInvitations({
      input: { emails: [EMAIL] },
      expectToFail: false,
      token: await getYcombinatorAdminAccessToken(),
    });

    const location = new URL(
      await completeSocialSignIn({
        provider: 'google',
        state: {
          workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
          billingCheckoutSessionState: BILLING_CHECKOUT_SESSION,
        },
      }),
    );

    expect(location.pathname).toBe(AppPath.Verify);
    expect(location.searchParams.get('loginToken')).toBeTruthy();
    expect(
      location.searchParams.get(BILLING_CHECKOUT_SESSION_QUERY_PARAM),
    ).toBe(BILLING_CHECKOUT_SESSION);
  });
});
