import { deleteUser } from 'test/integration/graphql/utils/delete-user.util';
import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { getAccessTokenForCredentials } from 'test/integration/graphql/utils/get-access-token-for-credentials.util';
import { getCurrentUserCanDeleteAccount } from 'test/integration/graphql/utils/get-current-user-can-delete-account.util';
import { signUpInWorkspaceOperationFactory } from 'test/integration/graphql/utils/sign-up-in-workspace-operation-factory.util';
import { signUp } from 'test/integration/graphql/utils/sign-up.util';
import { deleteOneSsoIdentityProvider } from 'test/integration/metadata/suites/sso-identity-provider/utils/delete-one-sso-identity-provider.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { countUserWorkspaceMemberships } from 'test/integration/saml-callback/utils/account-state-sql.util';
import { createLocalOidcIdentityProvider } from 'test/integration/sso/utils/create-local-oidc-identity-provider.util';
import { deleteSsoUser } from 'test/integration/sso/utils/delete-sso-user.util';
import { exchangeLoginToken } from 'test/integration/sso/utils/exchange-login-token.util';
import { getYcombinatorAdminAccessToken } from 'test/integration/sso/utils/get-ycombinator-admin-access-token.util';
import { openLocalOidcIssuer } from 'test/integration/sso/utils/open-local-oidc-issuer.util';
import { signInWithLocalOidcIssuer } from 'test/integration/sso/utils/sign-in-with-local-oidc-issuer.util';
import { type LocalOidcIssuer } from 'test/integration/sso/utils/start-local-oidc-issuer.util';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';
import { v4 as uuidv4 } from 'uuid';

import {
  SEED_APPLE_WORKSPACE_ID,
  SEED_YCOMBINATOR_WORKSPACE_ID,
} from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const MEMBER_PASSWORD = 'Password123!';

const joinWorkspaceThroughInviteLink = async ({
  email,
  workspaceId,
  workspaceInviteHash,
}: {
  email: string;
  workspaceId: string;
  workspaceInviteHash: string;
}) => {
  const response = await makeMetadataApiRequest(
    signUpInWorkspaceOperationFactory({
      email,
      password: MEMBER_PASSWORD,
      workspaceId,
      workspaceInviteHash,
    }),
    null,
  );

  expect(response.body.errors).toBeUndefined();
};

describe('Account deletion from an SSO session should fail', () => {
  let localOidcIssuer: LocalOidcIssuer;
  let ycombinatorAdminAccessToken: string;
  let identityProviderId: string;
  let memberEmail: string;

  beforeAll(async () => {
    localOidcIssuer = await openLocalOidcIssuer();
    ycombinatorAdminAccessToken = await getYcombinatorAdminAccessToken();
    identityProviderId = await createLocalOidcIdentityProvider({
      issuerUrl: localOidcIssuer.issuerUrl,
      token: ycombinatorAdminAccessToken,
    });
  });

  afterAll(async () => {
    await deleteOneSsoIdentityProvider({
      identityProviderId,
      token: ycombinatorAdminAccessToken,
      expectToFail: false,
    });
    await localOidcIssuer.close();
  });

  beforeEach(async () => {
    memberEmail = `sso-delete-user-${uuidv4()}@acme.test`;

    await signUp({
      input: { email: memberEmail, password: MEMBER_PASSWORD },
      expectToFail: false,
    });

    await joinWorkspaceThroughInviteLink({
      email: memberEmail,
      workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
      workspaceInviteHash: 'yc.dev-invite-hash',
    });

    await joinWorkspaceThroughInviteLink({
      email: memberEmail,
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      workspaceInviteHash: 'apple.dev-invite-hash',
    });
  });

  afterEach(async () => {
    await deleteSsoUser({
      accessToken: await getAccessTokenForCredentials({
        email: memberEmail,
        password: MEMBER_PASSWORD,
        workspaceSubdomain: 'yc',
      }),
    });
  });

  it('when the account also belongs to a workspace outside the identity provider', async () => {
    const accessToken = await exchangeLoginToken(
      await signInWithLocalOidcIssuer({
        identityProviderId,
        email: memberEmail,
      }),
    );

    assertIsDefinedOrThrow(accessToken);

    const { data } = await getCurrentUserCanDeleteAccount({
      accessToken,
      expectToFail: false,
    });

    expect(data.currentUser.canDeleteAccount).toBe(false);

    const { errors } = await deleteUser({ accessToken, expectToFail: true });

    expectOneNotInternalServerErrorSnapshot({ errors });
    expect(
      await countUserWorkspaceMemberships({
        email: memberEmail,
        workspaceId: SEED_APPLE_WORKSPACE_ID,
      }),
    ).toBe(1);
  });
});
