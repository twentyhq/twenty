import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { findCurrentWorkspaceInviteHash } from 'test/integration/graphql/utils/find-current-workspace-invite-hash.util';
import { SAML_IDENTITY_PROVIDER_CERTIFICATE } from 'test/integration/metadata/suites/sso-identity-provider/constants/saml-identity-provider-certificate.constant';
import { createOneOidcIdentityProvider } from 'test/integration/metadata/suites/sso-identity-provider/utils/create-one-oidc-identity-provider.util';
import { createOneSamlIdentityProvider } from 'test/integration/metadata/suites/sso-identity-provider/utils/create-one-saml-identity-provider.util';
import { deleteOneSsoIdentityProvider } from 'test/integration/metadata/suites/sso-identity-provider/utils/delete-one-sso-identity-provider.util';
import { updateOneSsoIdentityProvider } from 'test/integration/metadata/suites/sso-identity-provider/utils/update-one-sso-identity-provider.util';
import {
  generateSelfSignedSamlCredentials,
  type SelfSignedSamlCredentials,
} from 'test/integration/saml-callback/utils/generate-self-signed-saml-credentials.util';
import { postSelfSignedSamlAssertion } from 'test/integration/saml-callback/utils/post-self-signed-saml-assertion.util';
import {
  deleteSelfSignedSamlIdentityProvider,
  registerSelfSignedSamlIdentityProvider,
} from 'test/integration/saml-callback/utils/register-self-signed-saml-identity-provider.util';
import {
  buildSamlCallbackUrl,
  signSamlResponse,
} from 'test/integration/saml-callback/utils/sign-saml-response.util';
import { authorizeWithLocalOidcIssuer } from 'test/integration/sso/utils/authorize-with-local-oidc-issuer.util';
import { authorizeWithPassword } from 'test/integration/sso/utils/authorize-with-password.util';
import { completeOidcLogin } from 'test/integration/sso/utils/complete-oidc-login.util';
import { completeSamlLogin } from 'test/integration/sso/utils/complete-saml-login.util';
import { createTestOidcIdentityProvider } from 'test/integration/sso/utils/create-test-oidc-identity-provider.util';
import { deleteSsoConnectedAccounts } from 'test/integration/sso/utils/delete-sso-connected-accounts.util';
import { expectSsoErrorRedirect } from 'test/integration/sso/utils/expect-sso-error-redirect.util';
import { getAuthorizationUrlForSso } from 'test/integration/sso/utils/get-authorization-url-for-sso.util';
import { getSsoTestIdentityProvider } from 'test/integration/sso/utils/get-sso-test-identity-provider.util';
import { getYcombinatorAdminAccessToken } from 'test/integration/sso/utils/get-ycombinator-admin-access-token.util';
import { openLocalOidcIssuer } from 'test/integration/sso/utils/open-local-oidc-issuer.util';
import { replayOnTestApp } from 'test/integration/sso/utils/replay-on-test-app.util';
import { signInWithLocalOidcIssuer } from 'test/integration/sso/utils/sign-in-with-local-oidc-issuer.util';
import { signInWithOidc } from 'test/integration/sso/utils/sign-in-with-oidc.util';
import { startOidcLogin } from 'test/integration/sso/utils/start-oidc-login.util';
import { type LocalOidcIssuer } from 'test/integration/sso/utils/start-local-oidc-issuer.util';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';
import { v4 as uuidv4 } from 'uuid';

import { SsoIdentityProviderStatus } from 'src/engine/core-modules/sso/workspace-sso-identity-provider.entity';
import {
  SEED_APPLE_WORKSPACE_ID,
  SEED_YCOMBINATOR_WORKSPACE_ID,
} from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const APPLE_SUBDOMAIN = 'apple';
const YCOMBINATOR_SUBDOMAIN = 'yc';
const DEFAULT_SUBDOMAIN = 'app';

// Phil is a member of Apple and YCombinator; Scott is a member of Apple only
const PHIL_EMAIL = 'phil.schiler@apple.dev';
const SCOTT_EMAIL = 'scott.forstall@apple.dev';

// The OIDC strategy keys the login session by identity provider id
const buildMissingLoginSessionErrorMessage = (identityProviderId: string) =>
  `Authentication error: did not find expected authorization request details in session, req.session["${identityProviderId}"] is undefined`;

const replayRedirect = async (url: URL) => {
  const response = await replayOnTestApp(url);

  expect(response.status).toBe(302);

  return new URL(response.headers.location);
};

describe('SSO login should fail', () => {
  const testIdentityProvider = getSsoTestIdentityProvider();
  const createdIdentityProviders: {
    identityProviderId: string;
    token?: string;
  }[] = [];
  const selfSignedSamlCredentials = generateSelfSignedSamlCredentials();
  const selfSignedSamlIdentityProviderIds: string[] = [];
  let ycombinatorAdminAccessToken: string;
  let localOidcIssuer: LocalOidcIssuer;

  const createLocalOidcIdentityProvider = async ({
    token,
  }: { token?: string } = {}) => {
    const { data } = await createOneOidcIdentityProvider({
      expectToFail: false,
      token,
      input: {
        name: 'Local OIDC issuer',
        issuer: localOidcIssuer.issuerUrl,
        clientID: 'local-oidc-client',
        clientSecret: 'local-oidc-client-secret',
      },
    });

    const identityProviderId = data.createOIDCIdentityProvider.id;

    createdIdentityProviders.push({ identityProviderId, token });

    return identityProviderId;
  };

  const createOidcIdentityProvider = async ({
    token,
    clientSecret,
  }: { token?: string; clientSecret?: string } = {}) => {
    const identityProviderId = await createTestOidcIdentityProvider({
      token,
      clientSecret,
    });

    createdIdentityProviders.push({ identityProviderId, token });

    return identityProviderId;
  };

  const createSelfSignedSamlIdentityProvider = async (
    workspaceId: string = SEED_APPLE_WORKSPACE_ID,
  ) => {
    const identityProviderId = await registerSelfSignedSamlIdentityProvider({
      workspaceId,
      credentials: selfSignedSamlCredentials,
    });

    selfSignedSamlIdentityProviderIds.push(identityProviderId);

    return identityProviderId;
  };

  const postSamlAssertionAsPhil = ({
    identityProviderId,
    workspaceInviteHash,
    credentials = selfSignedSamlCredentials,
  }: {
    identityProviderId: string;
    workspaceInviteHash?: string;
    credentials?: SelfSignedSamlCredentials;
  }) =>
    postSelfSignedSamlAssertion({
      identityProviderId,
      workspaceInviteHash,
      credentials,
      email: PHIL_EMAIL,
    });

  const signSamlResponseAsPhil = (identityProviderId: string) =>
    signSamlResponse({
      identityProviderId,
      email: PHIL_EMAIL,
      privateKeyPem: selfSignedSamlCredentials.privateKeyPem,
      certificatePem: selfSignedSamlCredentials.certificatePem,
    });

  const signInAsPhil = (identityProviderId: string) =>
    signInWithOidc({
      identityProviderId,
      username: testIdentityProvider.member.username,
      password: testIdentityProvider.member.password,
    });

  const signInAsPhilOnLocalIssuer = ({
    identityProviderId,
    workspaceInviteHash,
  }: {
    identityProviderId: string;
    workspaceInviteHash?: string;
  }) =>
    signInWithLocalOidcIssuer({
      identityProviderId,
      workspaceInviteHash,
      email: PHIL_EMAIL,
    });

  const authorizeAsPhilOnLocalIssuer = (identityProviderId: string) =>
    authorizeWithLocalOidcIssuer({ identityProviderId, email: PHIL_EMAIL });

  const authorizeAsPhil = async (identityProviderId: string) => {
    const { data } = await getAuthorizationUrlForSso({
      input: { identityProviderId },
    });

    const { authorizationUrl, sessionCookie } = await startOidcLogin(
      new URL(data.getAuthorizationUrlForSSO.authorizationURL),
    );

    const callbackUrl = await authorizeWithPassword({
      authorizationUrl,
      username: testIdentityProvider.member.username,
      password: testIdentityProvider.member.password,
    });

    return { callbackUrl, sessionCookie };
  };

  beforeAll(async () => {
    ycombinatorAdminAccessToken = await getYcombinatorAdminAccessToken();
    localOidcIssuer = await openLocalOidcIssuer();
  });

  afterAll(async () => {
    await localOidcIssuer.close();
  });

  afterEach(async () => {
    for (const { identityProviderId, token } of createdIdentityProviders.splice(
      0,
    )) {
      await deleteOneSsoIdentityProvider({
        identityProviderId,
        token,
        expectToFail: false,
      });
    }

    for (const identityProviderId of selfSignedSamlIdentityProviderIds.splice(
      0,
    )) {
      await deleteSelfSignedSamlIdentityProvider(identityProviderId);
    }

    // A case that wrongly let Phil in would leave an SSO connected account behind
    await deleteSsoConnectedAccounts({ token: APPLE_PHIL_GUEST_ACCESS_TOKEN });
  });

  describe('OIDC', () => {
    it('when the login page asks for an unknown identity provider', async () => {
      const { errors } = await getAuthorizationUrlForSso({
        input: { identityProviderId: uuidv4() },
        expectToFail: true,
      });

      expectOneNotInternalServerErrorSnapshot({ errors });
    });

    it('when the login route targets an unknown identity provider', async () => {
      const redirectUrl = await replayRedirect(
        new URL(`http://localhost/auth/oidc/login/${uuidv4()}`),
      );

      expectSsoErrorRedirect({
        redirectUrl,
        workspaceSubdomain: DEFAULT_SUBDOMAIN,
        errorMessage: 'Identity provider not found',
      });
    });

    it('when the login route targets a SAML identity provider', async () => {
      const samlIdentityProviderId = uuidv4();

      await createOneSamlIdentityProvider({
        expectToFail: false,
        input: {
          id: samlIdentityProviderId,
          name: 'SAML identity provider',
          issuer: testIdentityProvider.oidc.issuer,
          ssoURL: `${testIdentityProvider.oidc.issuer}/sso`,
          certificate: SAML_IDENTITY_PROVIDER_CERTIFICATE,
        },
      });

      createdIdentityProviders.push({
        identityProviderId: samlIdentityProviderId,
      });

      const redirectUrl = await replayRedirect(
        new URL(`http://localhost/auth/oidc/login/${samlIdentityProviderId}`),
      );

      expectSsoErrorRedirect({
        redirectUrl,
        workspaceSubdomain: APPLE_SUBDOMAIN,
        errorMessage: 'Authentication error: Invalid Identity Provider type',
      });
    });

    it('when the identity provider is inactive', async () => {
      const identityProviderId = await createLocalOidcIdentityProvider();

      await updateOneSsoIdentityProvider({
        expectToFail: false,
        input: {
          id: identityProviderId,
          status: SsoIdentityProviderStatus.Inactive,
        },
      });

      expectSsoErrorRedirect({
        redirectUrl: await signInAsPhilOnLocalIssuer({ identityProviderId }),
        workspaceSubdomain: APPLE_SUBDOMAIN,
        errorMessage: 'Identity provider not found',
      });
    });

    it('when the invite hash belongs to another workspace', async () => {
      const identityProviderId = await createLocalOidcIdentityProvider();

      const { data } = await findCurrentWorkspaceInviteHash({
        token: ycombinatorAdminAccessToken,
      });
      const otherWorkspaceInviteHash = data.currentWorkspace.inviteHash;

      assertIsDefinedOrThrow(otherWorkspaceInviteHash);

      expectSsoErrorRedirect({
        redirectUrl: await signInAsPhilOnLocalIssuer({
          identityProviderId,
          workspaceInviteHash: otherWorkspaceInviteHash,
        }),
        workspaceSubdomain: APPLE_SUBDOMAIN,
        errorMessage: 'Identity provider does not belong to this workspace',
      });
    });

    it('when the invite hash is unknown', async () => {
      const identityProviderId = await createLocalOidcIdentityProvider();

      expectSsoErrorRedirect({
        redirectUrl: await signInAsPhilOnLocalIssuer({
          identityProviderId,
          workspaceInviteHash: uuidv4(),
        }),
        workspaceSubdomain: APPLE_SUBDOMAIN,
        errorMessage: 'Workspace not found',
      });
    });

    it('when the user is not a member of the identity provider workspace', async () => {
      const identityProviderId = await createLocalOidcIdentityProvider({
        token: ycombinatorAdminAccessToken,
      });

      expectSsoErrorRedirect({
        redirectUrl: await signInWithLocalOidcIssuer({
          identityProviderId,
          email: SCOTT_EMAIL,
        }),
        workspaceSubdomain: YCOMBINATOR_SUBDOMAIN,
        errorMessage: 'User does not have access to this workspace',
      });
    });

    it('when the client secret is wrong', async () => {
      const identityProviderId = await createOidcIdentityProvider({
        clientSecret: 'wrong-client-secret',
      });

      expectSsoErrorRedirect({
        redirectUrl: await signInAsPhil(identityProviderId),
        workspaceSubdomain: APPLE_SUBDOMAIN,
        errorMessage: /^Authentication error: invalid_client/,
      });
    });

    it('when the callback comes without the login session', async () => {
      const identityProviderId = await createLocalOidcIdentityProvider();

      const { callbackUrl } =
        await authorizeAsPhilOnLocalIssuer(identityProviderId);

      expectSsoErrorRedirect({
        redirectUrl: await completeOidcLogin({
          callbackUrl,
          sessionCookie: '',
        }),
        workspaceSubdomain: APPLE_SUBDOMAIN,
        errorMessage: buildMissingLoginSessionErrorMessage(identityProviderId),
      });
    });

    it('when the callback state names another identity provider', async () => {
      const identityProviderId = await createLocalOidcIdentityProvider();
      const otherIdentityProviderId = await createLocalOidcIdentityProvider();

      const { callbackUrl, sessionCookie } =
        await authorizeAsPhilOnLocalIssuer(identityProviderId);

      callbackUrl.searchParams.set(
        'state',
        JSON.stringify({ identityProviderId: otherIdentityProviderId }),
      );

      expectSsoErrorRedirect({
        redirectUrl: await completeOidcLogin({ callbackUrl, sessionCookie }),
        workspaceSubdomain: APPLE_SUBDOMAIN,
        errorMessage: buildMissingLoginSessionErrorMessage(
          otherIdentityProviderId,
        ),
      });
    });

    it('when the callback state is altered', async () => {
      const identityProviderId = await createLocalOidcIdentityProvider();

      const { callbackUrl, sessionCookie } =
        await authorizeAsPhilOnLocalIssuer(identityProviderId);

      callbackUrl.searchParams.set(
        'state',
        JSON.stringify({ identityProviderId, workspaceInviteHash: uuidv4() }),
      );

      expectSsoErrorRedirect({
        redirectUrl: await completeOidcLogin({ callbackUrl, sessionCookie }),
        workspaceSubdomain: APPLE_SUBDOMAIN,
        // openid-client fails a state mismatch without passing its message on
        errorMessage: 'Authentication error: Unauthorized',
      });
    });

    it('when the callback code comes from another login', async () => {
      const identityProviderId = await createOidcIdentityProvider();

      const { callbackUrl } = await authorizeAsPhil(identityProviderId);
      const { sessionCookie: otherLoginSessionCookie } =
        await authorizeAsPhil(identityProviderId);

      expectSsoErrorRedirect({
        redirectUrl: await completeOidcLogin({
          callbackUrl,
          sessionCookie: otherLoginSessionCookie,
        }),
        workspaceSubdomain: APPLE_SUBDOMAIN,
        errorMessage:
          'Authentication error: invalid_grant (PKCE verification failed.)',
      });
    });

    it('when the callback has no state', async () => {
      const redirectUrl = await replayRedirect(
        new URL('http://localhost/auth/oidc/callback?code=code'),
      );

      expectSsoErrorRedirect({
        redirectUrl,
        workspaceSubdomain: DEFAULT_SUBDOMAIN,
        errorMessage:
          'Authentication error: Invalid OIDC identity provider params',
      });
    });
  });

  describe('SAML', () => {
    it('when the login route targets an unknown identity provider', async () => {
      const redirectUrl = await replayRedirect(
        new URL(`http://localhost/auth/saml/login/${uuidv4()}`),
      );

      expectSsoErrorRedirect({
        redirectUrl,
        workspaceSubdomain: DEFAULT_SUBDOMAIN,
        errorMessage: 'Identity provider not found',
      });
    });

    it('when the login route targets an OIDC identity provider', async () => {
      const oidcIdentityProviderId = await createLocalOidcIdentityProvider();

      const redirectUrl = await replayRedirect(
        new URL(`http://localhost/auth/saml/login/${oidcIdentityProviderId}`),
      );

      expectSsoErrorRedirect({
        redirectUrl,
        workspaceSubdomain: APPLE_SUBDOMAIN,
        errorMessage: 'Authentication error: Invalid SAML identity provider',
      });
    });

    it('when the identity provider is inactive', async () => {
      const identityProviderId = await createSelfSignedSamlIdentityProvider();

      await updateOneSsoIdentityProvider({
        expectToFail: false,
        input: {
          id: identityProviderId,
          status: SsoIdentityProviderStatus.Inactive,
        },
      });

      expectSsoErrorRedirect({
        redirectUrl: await postSamlAssertionAsPhil({ identityProviderId }),
        workspaceSubdomain: APPLE_SUBDOMAIN,
        errorMessage: 'Identity provider not found',
      });
    });

    it('when the invite hash belongs to another workspace', async () => {
      const identityProviderId = await createSelfSignedSamlIdentityProvider();

      const { data } = await findCurrentWorkspaceInviteHash({
        token: ycombinatorAdminAccessToken,
      });
      const otherWorkspaceInviteHash = data.currentWorkspace.inviteHash;

      assertIsDefinedOrThrow(otherWorkspaceInviteHash);

      expectSsoErrorRedirect({
        redirectUrl: await postSamlAssertionAsPhil({
          identityProviderId,
          workspaceInviteHash: otherWorkspaceInviteHash,
        }),
        workspaceSubdomain: APPLE_SUBDOMAIN,
        errorMessage: 'Identity provider does not belong to this workspace',
      });
    });

    it('when the invite hash is unknown', async () => {
      const identityProviderId = await createSelfSignedSamlIdentityProvider();

      expectSsoErrorRedirect({
        redirectUrl: await postSamlAssertionAsPhil({
          identityProviderId,
          workspaceInviteHash: uuidv4(),
        }),
        workspaceSubdomain: APPLE_SUBDOMAIN,
        errorMessage: 'Workspace not found',
      });
    });

    it('when the user is not a member of the identity provider workspace', async () => {
      const identityProviderId = await createSelfSignedSamlIdentityProvider(
        SEED_YCOMBINATOR_WORKSPACE_ID,
      );

      expectSsoErrorRedirect({
        redirectUrl: await postSelfSignedSamlAssertion({
          identityProviderId,
          email: SCOTT_EMAIL,
          credentials: selfSignedSamlCredentials,
        }),
        workspaceSubdomain: YCOMBINATOR_SUBDOMAIN,
        errorMessage: 'User does not have access to this workspace',
      });
    });

    it('when the certificate is not the identity provider one', async () => {
      const identityProviderId = await createSelfSignedSamlIdentityProvider();

      expectSsoErrorRedirect({
        redirectUrl: await postSamlAssertionAsPhil({
          identityProviderId,
          credentials: generateSelfSignedSamlCredentials(),
        }),
        workspaceSubdomain: APPLE_SUBDOMAIN,
        errorMessage: 'Authentication error: Invalid signature',
      });
    });

    it('when the response is posted to another identity provider callback', async () => {
      const identityProviderId = await createSelfSignedSamlIdentityProvider();
      const otherIdentityProviderId =
        await createSelfSignedSamlIdentityProvider();

      expectSsoErrorRedirect({
        redirectUrl: await completeSamlLogin({
          callbackUrl: new URL(buildSamlCallbackUrl(otherIdentityProviderId)),
          samlResponse: signSamlResponseAsPhil(identityProviderId),
        }),
        workspaceSubdomain: APPLE_SUBDOMAIN,
        errorMessage: /^Authentication error: SAML assertion audience mismatch/,
      });
    });

    it('when the response is replayed', async () => {
      const identityProviderId = await createSelfSignedSamlIdentityProvider();

      const samlLogin = {
        callbackUrl: new URL(buildSamlCallbackUrl(identityProviderId)),
        samlResponse: signSamlResponseAsPhil(identityProviderId),
      };

      const firstRedirectUrl = await completeSamlLogin(samlLogin);

      expect(firstRedirectUrl.searchParams.get('loginToken')).toEqual(
        expect.any(String),
      );

      expectSsoErrorRedirect({
        redirectUrl: await completeSamlLogin(samlLogin),
        workspaceSubdomain: APPLE_SUBDOMAIN,
        errorMessage: 'SAML assertion has already been used',
      });
    });

    it('when the callback targets an unknown identity provider', async () => {
      expectSsoErrorRedirect({
        redirectUrl: await completeSamlLogin({
          callbackUrl: new URL(
            `http://localhost/auth/saml/callback/${uuidv4()}`,
          ),
          samlResponse: 'response',
        }),
        workspaceSubdomain: DEFAULT_SUBDOMAIN,
        errorMessage: 'Identity provider not found',
      });
    });
  });
});
