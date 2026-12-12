import { getServerAdmins } from 'test/integration/graphql/suites/admin-panel/utils/get-server-admins.util';
import { mockServerAdminWorkspaceId } from 'test/integration/graphql/suites/admin-panel/utils/mock-server-admin-workspace-id.util';
import { getAccessTokenForCredentials } from 'test/integration/graphql/utils/get-access-token-for-credentials.util';
import { clearInvitationSendingThrottle } from 'test/integration/graphql/utils/clear-invitation-sending-throttle.util';
import { getCurrentUser } from 'test/integration/graphql/utils/get-current-user.util';
import { impersonate } from 'test/integration/graphql/utils/impersonate.util';
import {
  deleteWorkspaceInvitationsByEmail,
  findWorkspaceInvitationsByEmail,
  seedWorkspaceInvitation,
} from 'test/integration/graphql/utils/seed-workspace-invitation.util';
import { signUpInWorkspaceOperationFactory } from 'test/integration/graphql/utils/sign-up-in-workspace-operation-factory.util';
import { signUp } from 'test/integration/graphql/utils/sign-up.util';
import { sendInvitations } from 'test/integration/graphql/suites/user-session/utils/send-invitations.util';
import { deleteOneSsoIdentityProvider } from 'test/integration/metadata/suites/sso-identity-provider/utils/delete-one-sso-identity-provider.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import {
  countUserWorkspaceMemberships,
  deleteUserByEmail,
  deleteUserWorkspaceMembership,
  getUserIsEmailVerified,
  setUserCanAccessFullAdminPanel,
} from 'test/integration/saml-callback/utils/account-state-sql.util';
import { deleteSsoConnectedAccounts } from 'test/integration/sso/utils/delete-sso-connected-accounts.util';
import { expectNotInternalServerErrorSsoRedirectSnapshot } from 'test/integration/sso/utils/expect-not-internal-server-error-sso-redirect-snapshot.util';
import { createLocalOidcIdentityProvider } from 'test/integration/sso/utils/create-local-oidc-identity-provider.util';
import { exchangeLoginToken } from 'test/integration/sso/utils/exchange-login-token.util';
import { getYcombinatorAdminAccessToken } from 'test/integration/sso/utils/get-ycombinator-admin-access-token.util';
import { openLocalOidcIssuer } from 'test/integration/sso/utils/open-local-oidc-issuer.util';
import { signInWithLocalOidcIssuer } from 'test/integration/sso/utils/sign-in-with-local-oidc-issuer.util';
import { type LocalOidcIssuer } from 'test/integration/sso/utils/start-local-oidc-issuer.util';
import { updateConfigVariable } from 'test/integration/twenty-config/utils/update-config-variable.util';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';
import { v4 as uuidv4 } from 'uuid';

import {
  SEED_APPLE_WORKSPACE_ID,
  SEED_YCOMBINATOR_WORKSPACE_ID,
} from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-users.util';

const YCOMBINATOR_SUBDOMAIN = 'yc';
const YCOMBINATOR_INVITE_HASH = 'yc.dev-invite-hash';

// Phil is a member of both Apple and YCombinator; Scott is a member of Apple only.
const YC_MEMBER_EMAIL = 'phil.schiler@apple.dev';
const NON_YC_MEMBER_EMAIL = 'scott.forstall@apple.dev';
const OTHER_INVITED_EMAIL = 'sso-invite-token-other@example.com';
const UNVERIFIED_ACCOUNT_PASSWORD = 'Password123!';

describe('OIDC callback sign-in', () => {
  let localOidcIssuer: LocalOidcIssuer;
  let ycombinatorAdminAccessToken: string;

  const registerLocalOidcIdentityProvider = () =>
    createLocalOidcIdentityProvider({
      issuerUrl: localOidcIssuer.issuerUrl,
      token: ycombinatorAdminAccessToken,
    });

  const deleteLocalOidcIdentityProvider = (identityProviderId: string) =>
    deleteOneSsoIdentityProvider({
      identityProviderId,
      token: ycombinatorAdminAccessToken,
      expectToFail: false,
    });

  beforeAll(async () => {
    localOidcIssuer = await openLocalOidcIssuer();
    ycombinatorAdminAccessToken = await getYcombinatorAdminAccessToken();
  });

  afterAll(async () => {
    await localOidcIssuer.close();
  });

  describe('existing accounts that are not members of the workspace', () => {
    let identityProviderId: string | undefined;

    afterEach(async () => {
      if (isDefined(identityProviderId)) {
        await deleteLocalOidcIdentityProvider(identityProviderId);
        identityProviderId = undefined;
      }

      await clearInvitationSendingThrottle({ email: NON_YC_MEMBER_EMAIL });

      await deleteWorkspaceInvitationsByEmail({
        email: NON_YC_MEMBER_EMAIL,
        workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
      });

      // Keeps the case rerunnable if the join went through
      await deleteUserWorkspaceMembership({
        email: NON_YC_MEMBER_EMAIL,
        workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
      });

      await setUserCanAccessFullAdminPanel({
        email: NON_YC_MEMBER_EMAIL,
        canAccessFullAdminPanel: false,
      });
    });

    it('refuses an existing account holding a pending personal invitation', async () => {
      identityProviderId = await registerLocalOidcIdentityProvider();

      await sendInvitations({
        input: { emails: [NON_YC_MEMBER_EMAIL] },
        expectToFail: false,
        token: ycombinatorAdminAccessToken,
      });

      const redirectUrl = await signInWithLocalOidcIssuer({
        identityProviderId,
        email: NON_YC_MEMBER_EMAIL,
      });

      expect(redirectUrl.searchParams.get('loginToken')).toBeNull();
      expect(
        await countUserWorkspaceMemberships({
          email: NON_YC_MEMBER_EMAIL,
          workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
        }),
      ).toBe(0);
    });

    it('lets an existing account join with the personal invite token from its invitation email', async () => {
      identityProviderId = await registerLocalOidcIdentityProvider();

      await sendInvitations({
        input: { emails: [NON_YC_MEMBER_EMAIL] },
        expectToFail: false,
        token: ycombinatorAdminAccessToken,
      });

      const [invitation] = await findWorkspaceInvitationsByEmail({
        email: NON_YC_MEMBER_EMAIL,
        workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
      });

      assertIsDefinedOrThrow(invitation);

      const redirectUrl = await signInWithLocalOidcIssuer({
        identityProviderId,
        email: NON_YC_MEMBER_EMAIL,
        workspacePersonalInviteToken: invitation.value,
      });

      expect(redirectUrl.searchParams.get('loginToken')).not.toBeNull();
      expect(
        await countUserWorkspaceMemberships({
          email: NON_YC_MEMBER_EMAIL,
          workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
        }),
      ).toBe(1);
      expect(
        await findWorkspaceInvitationsByEmail({
          email: NON_YC_MEMBER_EMAIL,
          workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
        }),
      ).toHaveLength(0);
    });

    it('refuses an existing account presenting a personal invite token issued for another email', async () => {
      identityProviderId = await registerLocalOidcIdentityProvider();

      await sendInvitations({
        input: { emails: [OTHER_INVITED_EMAIL] },
        expectToFail: false,
        token: ycombinatorAdminAccessToken,
      });

      const [otherInvitation] = await findWorkspaceInvitationsByEmail({
        email: OTHER_INVITED_EMAIL,
        workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
      });

      assertIsDefinedOrThrow(otherInvitation);

      try {
        const redirectUrl = await signInWithLocalOidcIssuer({
          identityProviderId,
          email: NON_YC_MEMBER_EMAIL,
          workspacePersonalInviteToken: otherInvitation.value,
        });

        expectNotInternalServerErrorSsoRedirectSnapshot(redirectUrl);
        expect(
          await countUserWorkspaceMemberships({
            email: NON_YC_MEMBER_EMAIL,
            workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
          }),
        ).toBe(0);
      } finally {
        await clearInvitationSendingThrottle({ email: OTHER_INVITED_EMAIL });
        await deleteWorkspaceInvitationsByEmail({
          email: OTHER_INVITED_EMAIL,
          workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
        });
      }
    });

    it('refuses an existing account presenting an expired personal invite token', async () => {
      identityProviderId = await registerLocalOidcIdentityProvider();

      const expiredInviteToken = `expired-${uuidv4()}`;

      await seedWorkspaceInvitation({
        email: NON_YC_MEMBER_EMAIL,
        value: expiredInviteToken,
        expiresAt: new Date(Date.now() - 60_000),
        workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
      });

      const redirectUrl = await signInWithLocalOidcIssuer({
        identityProviderId,
        email: NON_YC_MEMBER_EMAIL,
        workspacePersonalInviteToken: expiredInviteToken,
      });

      expectNotInternalServerErrorSsoRedirectSnapshot(redirectUrl);
      expect(
        await countUserWorkspaceMemberships({
          email: NON_YC_MEMBER_EMAIL,
          workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
        }),
      ).toBe(0);
    });

    it('refuses an existing account presenting a personal invite token from another workspace', async () => {
      identityProviderId = await registerLocalOidcIdentityProvider();

      const otherWorkspaceInviteToken = `other-workspace-${uuidv4()}`;

      await seedWorkspaceInvitation({
        email: NON_YC_MEMBER_EMAIL,
        value: otherWorkspaceInviteToken,
        expiresAt: new Date(Date.now() + 60 * 60_000),
        workspaceId: SEED_APPLE_WORKSPACE_ID,
      });

      try {
        const redirectUrl = await signInWithLocalOidcIssuer({
          identityProviderId,
          email: NON_YC_MEMBER_EMAIL,
          workspacePersonalInviteToken: otherWorkspaceInviteToken,
        });

        expectNotInternalServerErrorSsoRedirectSnapshot(redirectUrl);
        expect(
          await countUserWorkspaceMemberships({
            email: NON_YC_MEMBER_EMAIL,
            workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
          }),
        ).toBe(0);
      } finally {
        await deleteWorkspaceInvitationsByEmail({
          email: NON_YC_MEMBER_EMAIL,
          workspaceId: SEED_APPLE_WORKSPACE_ID,
        });
      }
    });

    it('refuses an existing account presenting an unknown personal invite token', async () => {
      identityProviderId = await registerLocalOidcIdentityProvider();

      const redirectUrl = await signInWithLocalOidcIssuer({
        identityProviderId,
        email: NON_YC_MEMBER_EMAIL,
        workspacePersonalInviteToken: 'unknown-personal-invite-token',
      });

      expectNotInternalServerErrorSsoRedirectSnapshot(redirectUrl);
      expect(
        await countUserWorkspaceMemberships({
          email: NON_YC_MEMBER_EMAIL,
          workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
        }),
      ).toBe(0);
    });

    it('refuses an existing account joining through the public invite link', async () => {
      identityProviderId = await registerLocalOidcIdentityProvider();

      const redirectUrl = await signInWithLocalOidcIssuer({
        identityProviderId,
        email: NON_YC_MEMBER_EMAIL,
        workspaceInviteHash: YCOMBINATOR_INVITE_HASH,
      });

      expect(redirectUrl.searchParams.get('loginToken')).toBeNull();
      expect(
        await countUserWorkspaceMemberships({
          email: NON_YC_MEMBER_EMAIL,
          workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
        }),
      ).toBe(0);
    });

    it('refuses an existing account with admin panel access, even with its personal invite token', async () => {
      await setUserCanAccessFullAdminPanel({
        email: NON_YC_MEMBER_EMAIL,
        canAccessFullAdminPanel: true,
      });

      identityProviderId = await registerLocalOidcIdentityProvider();

      await sendInvitations({
        input: { emails: [NON_YC_MEMBER_EMAIL] },
        expectToFail: false,
        token: ycombinatorAdminAccessToken,
      });

      const [invitation] = await findWorkspaceInvitationsByEmail({
        email: NON_YC_MEMBER_EMAIL,
        workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
      });

      assertIsDefinedOrThrow(invitation);

      const redirectUrl = await signInWithLocalOidcIssuer({
        identityProviderId,
        email: NON_YC_MEMBER_EMAIL,
        workspacePersonalInviteToken: invitation.value,
      });

      expectNotInternalServerErrorSsoRedirectSnapshot(redirectUrl);
      expect(
        await countUserWorkspaceMemberships({
          email: NON_YC_MEMBER_EMAIL,
          workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
        }),
      ).toBe(0);
    });
  });

  describe('unverified password accounts', () => {
    let identityProviderId: string | undefined;
    let unverifiedEmail: string | undefined;
    let isEmailVerificationRequired = false;

    beforeEach(async () => {
      unverifiedEmail = `unverified-${uuidv4()}@acme.test`;

      await signUp({
        input: {
          email: unverifiedEmail,
          password: UNVERIFIED_ACCOUNT_PASSWORD,
        },
        expectToFail: false,
      });
    });

    afterEach(async () => {
      if (isDefined(identityProviderId)) {
        await deleteLocalOidcIdentityProvider(identityProviderId);
        identityProviderId = undefined;
      }

      if (isDefined(unverifiedEmail)) {
        await deleteWorkspaceInvitationsByEmail({
          email: unverifiedEmail,
          workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
        });
        await deleteUserByEmail(unverifiedEmail);
        unverifiedEmail = undefined;
      }

      if (isEmailVerificationRequired) {
        await updateConfigVariable({
          input: { key: 'IS_EMAIL_VERIFICATION_REQUIRED', value: false },
        });
        isEmailVerificationRequired = false;
      }
    });

    it('leaves an unverified password account unverified', async () => {
      assertIsDefinedOrThrow(unverifiedEmail);

      await updateConfigVariable({
        input: { key: 'IS_EMAIL_VERIFICATION_REQUIRED', value: true },
      });
      isEmailVerificationRequired = true;

      expect(await getUserIsEmailVerified(unverifiedEmail)).toBe(false);

      identityProviderId = await registerLocalOidcIdentityProvider();

      await sendInvitations({
        input: { emails: [unverifiedEmail] },
        expectToFail: false,
        token: ycombinatorAdminAccessToken,
      });

      const redirectUrl = await signInWithLocalOidcIssuer({
        identityProviderId,
        email: unverifiedEmail,
      });

      expect(redirectUrl.searchParams.get('loginToken')).toBeNull();
      expect(await getUserIsEmailVerified(unverifiedEmail)).toBe(false);
      expect(
        await countUserWorkspaceMemberships({
          email: unverifiedEmail,
          workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
        }),
      ).toBe(0);
    });

    it('refuses an unverified password account presenting its personal invite token and leaves it unverified', async () => {
      assertIsDefinedOrThrow(unverifiedEmail);

      await updateConfigVariable({
        input: { key: 'IS_EMAIL_VERIFICATION_REQUIRED', value: true },
      });
      isEmailVerificationRequired = true;

      identityProviderId = await registerLocalOidcIdentityProvider();

      await sendInvitations({
        input: { emails: [unverifiedEmail] },
        expectToFail: false,
        token: ycombinatorAdminAccessToken,
      });

      const [invitation] = await findWorkspaceInvitationsByEmail({
        email: unverifiedEmail,
        workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
      });

      assertIsDefinedOrThrow(invitation);

      const redirectUrl = await signInWithLocalOidcIssuer({
        identityProviderId,
        email: unverifiedEmail,
        workspacePersonalInviteToken: invitation.value,
      });

      expectNotInternalServerErrorSsoRedirectSnapshot(redirectUrl);
      expect(await getUserIsEmailVerified(unverifiedEmail)).toBe(false);
      expect(
        await countUserWorkspaceMemberships({
          email: unverifiedEmail,
          workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
        }),
      ).toBe(0);
    });

    it('signs a member in without verifying their password account', async () => {
      assertIsDefinedOrThrow(unverifiedEmail);

      const joinResponse = await makeMetadataApiRequest(
        signUpInWorkspaceOperationFactory({
          email: unverifiedEmail,
          password: UNVERIFIED_ACCOUNT_PASSWORD,
          workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
          workspaceInviteHash: YCOMBINATOR_INVITE_HASH,
        }),
        null,
      );

      expect(joinResponse.body.errors).toBeUndefined();
      expect(await getUserIsEmailVerified(unverifiedEmail)).toBe(false);

      identityProviderId = await registerLocalOidcIdentityProvider();

      const redirectUrl = await signInWithLocalOidcIssuer({
        identityProviderId,
        email: unverifiedEmail,
      });

      expect(redirectUrl.searchParams.get('errorMessage')).toBeNull();
      expect(await exchangeLoginToken(redirectUrl)).toBeDefined();
      expect(await getUserIsEmailVerified(unverifiedEmail)).toBe(false);
    });
  });

  describe('successful sign-in', () => {
    let identityProviderId: string | undefined;
    let newcomerEmail: string | undefined;

    afterEach(async () => {
      if (isDefined(identityProviderId)) {
        await deleteLocalOidcIdentityProvider(identityProviderId);
        identityProviderId = undefined;
      }

      // The member sign-in leaves an SSO connected account behind
      await deleteSsoConnectedAccounts({
        token: await getAccessTokenForCredentials({
          email: YC_MEMBER_EMAIL,
          workspaceSubdomain: YCOMBINATOR_SUBDOMAIN,
        }),
      });

      if (isDefined(newcomerEmail)) {
        await deleteWorkspaceInvitationsByEmail({
          email: newcomerEmail,
          workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
        });
        await deleteUserByEmail(newcomerEmail);
        newcomerEmail = undefined;
      }
    });

    it('signs an existing workspace member in through their workspace identity provider', async () => {
      identityProviderId = await registerLocalOidcIdentityProvider();

      const redirectUrl = await signInWithLocalOidcIssuer({
        identityProviderId,
        email: YC_MEMBER_EMAIL,
      });

      expect(redirectUrl.searchParams.get('errorMessage')).toBeNull();

      const accessToken = await exchangeLoginToken(redirectUrl);

      assertIsDefinedOrThrow(accessToken);

      const { data } = await getCurrentUser({
        accessToken,
        expectToFail: false,
      });

      expect(data.currentUser).toMatchObject({
        id: USER_DATA_SEED_IDS.PHIL,
        currentWorkspace: { id: SEED_YCOMBINATOR_WORKSPACE_ID },
      });
    });

    it('refuses server admin access to a flagged member signed in through the workspace identity provider', async () => {
      mockServerAdminWorkspaceId(undefined);

      try {
        identityProviderId = await registerLocalOidcIdentityProvider();

        const redirectUrl = await signInWithLocalOidcIssuer({
          identityProviderId,
          email: YC_MEMBER_EMAIL,
        });

        const accessToken = await exchangeLoginToken(redirectUrl);

        assertIsDefinedOrThrow(accessToken);

        const { errors: serverAdminsErrors } = await getServerAdmins({
          token: accessToken,
          expectToFail: true,
        });
        const { data } = await getCurrentUser({
          accessToken,
          expectToFail: false,
        });

        const { errors: impersonateErrors } = await impersonate({
          userId: USER_DATA_SEED_IDS.TIM,
          workspaceId: SEED_APPLE_WORKSPACE_ID,
          accessToken,
          expectToFail: true,
        });

        expect(serverAdminsErrors).toBeDefined();
        expect(impersonateErrors).toBeDefined();
        expect(data.currentUser.canAccessFullAdminPanel).toBe(false);
        expect(data.currentUser.canImpersonate).toBe(false);
      } finally {
        jest.restoreAllMocks();
      }
    });

    it('signs a brand new invited user up through the identity provider', async () => {
      newcomerEmail = `newcomer-${uuidv4()}@acme.test`;

      identityProviderId = await registerLocalOidcIdentityProvider();

      await sendInvitations({
        input: { emails: [newcomerEmail] },
        expectToFail: false,
        token: ycombinatorAdminAccessToken,
      });

      const redirectUrl = await signInWithLocalOidcIssuer({
        identityProviderId,
        email: newcomerEmail,
      });

      expect(redirectUrl.searchParams.get('errorMessage')).toBeNull();

      const accessToken = await exchangeLoginToken(redirectUrl);

      assertIsDefinedOrThrow(accessToken);

      const { data } = await getCurrentUser({
        accessToken,
        expectToFail: false,
      });

      expect(data.currentUser).toMatchObject({
        email: newcomerEmail,
        currentWorkspace: { id: SEED_YCOMBINATOR_WORKSPACE_ID },
      });
    });
  });
});
