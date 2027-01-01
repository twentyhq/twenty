import crypto from 'crypto';

import gql from 'graphql-tag';
import request from 'supertest';
import { In, Not } from 'typeorm';
import { googleIdentityHandlers } from 'test/integration/google/mocks/google-identity-handlers.util';
import { googleTokenHandlers } from 'test/integration/google/mocks/google-token-handlers.util';
import { sendInvitations } from 'test/integration/graphql/suites/user-session/utils/send-invitations.util';
import {
  buildAppleWorkspaceOrigin,
  buildWorkspaceOriginForSubdomain,
} from 'test/integration/graphql/utils/build-apple-workspace-origin.util';
import { completeSocialSignIn } from 'test/integration/graphql/utils/complete-social-sign-in.util';
import { getAuthTokensFromLoginToken } from 'test/integration/graphql/utils/get-auth-tokens-from-login-token.util';
import { getCurrentUser } from 'test/integration/graphql/utils/get-current-user.util';
import { getLoginTokenFromCredentials } from 'test/integration/graphql/utils/get-login-token-from-credentials.util';
import { impersonate } from 'test/integration/graphql/utils/impersonate.util';
import {
  deleteWorkspaceInvitationsByEmail,
  seedWorkspaceInvitation,
} from 'test/integration/graphql/utils/seed-workspace-invitation.util';
import { setUserWorkspaceSuspendedAt } from 'test/integration/graphql/utils/set-user-workspace-suspended-at.util';
import { signUpInWorkspaceOperationFactory } from 'test/integration/graphql/utils/sign-up-in-workspace-operation-factory.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { microsoftAuthHandlers } from 'test/integration/microsoft/mocks/microsoft-auth-handlers.util';
import { clearOAuthRateLimits } from 'test/integration/oauth/utils/clear-oauth-rate-limits.util';
import {
  registerOAuthClient,
  requestOAuthAuthorizationCodeGrant,
} from 'test/integration/oauth/utils/connect-oauth-client.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { setupHttpMock } from 'test/integration/utils/http-mock.util';
import { mockConfigVariables } from 'test/integration/utils/mock-config-variables.util';

import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import {
  SEED_APPLE_WORKSPACE_ID,
  SEED_YCOMBINATOR_WORKSPACE_ID,
} from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { USER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-users.util';

const EMAIL = 'jony.ive@apple.dev';
const PASSWORD = 'tim@apple.dev';
const SUSPENDED_MESSAGE = 'User is suspended in this workspace';

const suspendJony = () =>
  setUserWorkspaceSuspendedAt({
    userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
    suspendedAt: new Date(),
  });

const reactivateJony = () =>
  setUserWorkspaceSuspendedAt({
    userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
    suspendedAt: null,
  });

const signInToWorkspace = ({
  origin,
  password = PASSWORD,
}: {
  origin: string;
  password?: string;
}) =>
  getLoginTokenFromCredentials({ input: { email: EMAIL, password, origin } });

const findAvailableWorkspaceIds = async () => {
  const response = await makeMetadataApiRequest(
    {
      query: gql`
        mutation SignIn($email: String!, $password: String!) {
          signIn(email: $email, password: $password) {
            availableWorkspaces {
              availableWorkspacesForSignIn {
                id
              }
              availableWorkspacesForSignUp {
                id
              }
            }
          }
        }
      `,
      variables: { email: EMAIL, password: PASSWORD },
    },
    null,
  );

  expect(response.body.errors).toBeUndefined();

  const { availableWorkspacesForSignIn, availableWorkspacesForSignUp } =
    response.body.data.signIn.availableWorkspaces;

  return {
    signIn: availableWorkspacesForSignIn.map(({ id }: { id: string }) => id),
    signUp: availableWorkspacesForSignUp.map(({ id }: { id: string }) => id),
  };
};

describe('Suspended member access (integration)', () => {
  afterEach(async () => {
    await reactivateJony();
  });

  it('refuses requests while suspended and accepts them again once reactivated', async () => {
    await suspendJony();

    const { errors } = await getCurrentUser({
      accessToken: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      expectToFail: true,
    });

    expect(errors[0].message).toBe(SUSPENDED_MESSAGE);
    expect(errors[0].extensions.code).toBe('UNAUTHENTICATED');

    const restResponse = await request(`http://localhost:${APP_PORT}`)
      .get('/rest/companies')
      .set('Authorization', `Bearer ${APPLE_JONY_MEMBER_ACCESS_TOKEN}`);

    expect(restResponse.status).toBe(401);

    await reactivateJony();

    const { data } = await getCurrentUser({
      accessToken: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      expectToFail: false,
    });

    expect(data.currentUser.id).toBe(USER_DATA_SEED_IDS.JONY);
  });

  it('refuses to sign in, and only says why when the password is right', async () => {
    await suspendJony();

    const wrongPassword = await signInToWorkspace({
      origin: buildAppleWorkspaceOrigin(),
      password: 'wrong-password',
    });

    expect(wrongPassword.errors[0].message).toBe('Wrong password');

    const rightPassword = await signInToWorkspace({
      origin: buildAppleWorkspaceOrigin(),
    });

    expect(rightPassword.errors[0].message).toBe(SUSPENDED_MESSAGE);
    expect(rightPassword.errors[0].extensions.code).toBe('FORBIDDEN');
    expect(rightPassword.errors[0].extensions.userFriendlyMessage).toBe(
      'Your access to this workspace is suspended. Contact a workspace admin.',
    );
  });

  it('refuses a login token issued before the suspension', async () => {
    const { data } = await signInToWorkspace({
      origin: buildAppleWorkspaceOrigin(),
    });

    await suspendJony();

    const { errors } = await getAuthTokensFromLoginToken({
      loginToken: data.getLoginTokenFromCredentials.loginToken.token,
      origin: buildAppleWorkspaceOrigin(),
      expectToFail: true,
    });

    expect(errors[0].message).toBe(SUSPENDED_MESSAGE);
  });

  it('keeps the other workspaces of the member working', async () => {
    await suspendJony();

    const origin = buildWorkspaceOriginForSubdomain('yc');
    const { data } = await signInToWorkspace({ origin });
    const { data: tokensData } = await getAuthTokensFromLoginToken({
      loginToken: data.getLoginTokenFromCredentials.loginToken.token,
      origin,
      expectToFail: false,
    });

    const { data: currentUserData } = await getCurrentUser({
      accessToken:
        tokensData.getAuthTokensFromLoginToken.tokens
          .accessOrWorkspaceAgnosticToken.token,
      expectToFail: false,
    });

    expect(currentUserData.currentUser.currentWorkspace?.id).toBe(
      SEED_YCOMBINATOR_WORKSPACE_ID,
    );
  });

  it('does not offer the workspace to sign in to or to join', async () => {
    await seedWorkspaceInvitation({
      email: EMAIL,
      value: crypto.randomUUID(),
      expiresAt: new Date(Date.now() + 60_000),
    });

    try {
      expect((await findAvailableWorkspaceIds()).signIn).toContain(
        SEED_APPLE_WORKSPACE_ID,
      );

      await suspendJony();

      const { signIn, signUp } = await findAvailableWorkspaceIds();

      expect(signIn).not.toContain(SEED_APPLE_WORKSPACE_ID);
      expect(signUp).not.toContain(SEED_APPLE_WORKSPACE_ID);
      expect(signIn).toContain(SEED_YCOMBINATOR_WORKSPACE_ID);
    } finally {
      await deleteWorkspaceInvitationsByEmail({ email: EMAIL });
    }
  });

  it('does not let the member back in by signing up again', async () => {
    await suspendJony();

    const response = await makeMetadataApiRequest(
      signUpInWorkspaceOperationFactory({
        email: EMAIL,
        password: PASSWORD,
        workspaceId: SEED_APPLE_WORKSPACE_ID,
      }),
      null,
    );

    expect(response.body.errors[0].message).toBe(SUSPENDED_MESSAGE);
  });

  it('asks to reactivate a suspended member instead of inviting them', async () => {
    await suspendJony();

    const { data } = await sendInvitations({ input: { emails: [EMAIL] } });

    expect(data.sendInvitations.success).toBe(false);
    expect(data.sendInvitations.errors).toEqual([
      'This member is suspended. Reactivate them instead of sending an invitation.',
    ]);
  });

  it('refuses to impersonate a suspended member', async () => {
    const impersonateJony = (expectToFail: boolean) =>
      impersonate({
        userId: USER_DATA_SEED_IDS.JONY,
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        accessToken: APPLE_JANE_ADMIN_ACCESS_TOKEN,
        expectToFail,
      });

    expect((await impersonateJony(false)).errors).toBeUndefined();

    await suspendJony();

    const { errors } = await impersonateJony(true);

    expect(errors[0].message).toBe(
      'Suspended members cannot impersonate or be impersonated',
    );
  });

  it('ends an impersonation session once the impersonator is suspended', async () => {
    const { data } = await impersonate({
      userId: USER_DATA_SEED_IDS.JONY,
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      accessToken: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      expectToFail: false,
    });
    const { data: tokensData } = await getAuthTokensFromLoginToken({
      loginToken: data.impersonate.loginToken.token,
      origin: buildAppleWorkspaceOrigin(),
      expectToFail: false,
    });
    const { token: accessToken } =
      tokensData.getAuthTokensFromLoginToken.tokens
        .accessOrWorkspaceAgnosticToken;

    await getCurrentUser({ accessToken, expectToFail: false });

    try {
      await setUserWorkspaceSuspendedAt({
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
        suspendedAt: new Date(),
      });

      const { errors } = await getCurrentUser({
        accessToken,
        expectToFail: true,
      });

      expect(errors[0].message).toBe(
        'Suspended members cannot impersonate or be impersonated',
      );
      expect(errors[0].extensions.code).toBe('UNAUTHENTICATED');
    } finally {
      await setUserWorkspaceSuspendedAt({
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
        suspendedAt: null,
      });
    }
  });

  describe.each(['google', 'microsoft'] as const)(
    'through %s sign-in',
    (provider) => {
      setupHttpMock(
        ...googleTokenHandlers(),
        ...googleIdentityHandlers(EMAIL),
        ...microsoftAuthHandlers(EMAIL),
      );

      const signIn = async () =>
        new URL(
          await completeSocialSignIn({
            provider,
            state: { workspaceId: SEED_APPLE_WORKSPACE_ID },
          }),
        );

      const connectedAccountRepository = () =>
        getCoreRepository<ConnectedAccountEntity>(ConnectedAccountEntity);
      let initialConnectedAccounts: ConnectedAccountEntity[];

      beforeAll(async () => {
        mockConfigVariables({ AUTH_MICROSOFT_ENABLED: true });
        initialConnectedAccounts = await connectedAccountRepository().findBy({
          userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
        });
      });

      afterAll(async () => {
        jest.restoreAllMocks();
        await connectedAccountRepository().delete({
          userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
          id: Not(In(initialConnectedAccounts.map(({ id }) => id))),
        });
        await connectedAccountRepository().save(initialConnectedAccounts);
      });

      it('refuses a suspended member, and lets them in once reactivated', async () => {
        await suspendJony();

        const refused = await signIn();

        expect(refused.searchParams.get('errorMessage')).toBe(
          SUSPENDED_MESSAGE,
        );
        expect(refused.searchParams.has('loginToken')).toBe(false);

        await reactivateJony();

        const accepted = await signIn();

        expect(accepted.searchParams.has('errorMessage')).toBe(false);
        expect(accepted.searchParams.has('loginToken')).toBe(true);
      });
    },
  );

  describe('through a connected OAuth client', () => {
    let clientId: string;
    let applicationUniversalIdentifier: string;

    const postToken = (body: Record<string, unknown>) =>
      request(`http://localhost:${APP_PORT}`)
        .post('/oauth/token')
        .send({ client_id: clientId, ...body });

    const requestCode = () =>
      requestOAuthAuthorizationCodeGrant({
        clientId,
        token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      });

    const isActive = async (token: string) => {
      const { body } = await request(`http://localhost:${APP_PORT}`)
        .post('/oauth/introspect')
        .send({ token, client_id: clientId })
        .expect(200);

      return body.active;
    };

    beforeAll(async () => {
      await clearOAuthRateLimits();

      ({ clientId, applicationUniversalIdentifier } = await registerOAuthClient(
        'Suspended member client',
      ));
    });

    afterAll(async () => {
      await global.testDataSource.query(
        `DELETE FROM core."appToken" WHERE context->>'clientId' = $1`,
        [clientId],
      );
      await cleanupApplicationAndAppRegistration({
        applicationUniversalIdentifier,
      });
    });

    it('refuses an authorization code issued before the suspension', async () => {
      const codeExchange = await requestCode();

      await suspendJony();

      const { status, body } = await postToken(codeExchange);

      expect(status).toBe(400);
      expect(body.error).toBe('invalid_grant');
    });

    it('cuts the client off, and restores it on reactivation', async () => {
      const { body: tokens } = await postToken(await requestCode()).expect(200);

      expect(await isActive(tokens.access_token)).toBe(true);

      await suspendJony();

      expect(await isActive(tokens.access_token)).toBe(false);
      expect(await isActive(tokens.refresh_token)).toBe(false);

      const { errors } = await getCurrentUser({
        accessToken: tokens.access_token,
        expectToFail: true,
      });

      expect(errors[0].message).toBe(SUSPENDED_MESSAGE);

      const refused = await postToken({
        grant_type: 'refresh_token',
        refresh_token: tokens.refresh_token,
      });

      expect(refused.status).toBe(400);
      expect(refused.body.error).toBe('invalid_grant');

      await reactivateJony();

      await postToken({
        grant_type: 'refresh_token',
        refresh_token: tokens.refresh_token,
      }).expect(200);
    });
  });
});
