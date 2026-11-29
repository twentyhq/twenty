import { clearApprovedAccessDomainValidationEmailThrottle } from 'test/integration/graphql/utils/clear-approved-access-domain-validation-email-throttle.util';
import { clearInvitationSendingThrottle } from 'test/integration/graphql/utils/clear-invitation-sending-throttle.util';
import { createApprovedAccessDomain } from 'test/integration/graphql/utils/create-approved-access-domain.util';
import { deleteApprovedAccessDomain } from 'test/integration/graphql/utils/delete-approved-access-domain.util';
import { findCurrentWorkspaceInviteHash } from 'test/integration/graphql/utils/find-current-workspace-invite-hash.util';
import { getCurrentUser } from 'test/integration/graphql/utils/get-current-user.util';
import { deleteWorkspaceInvitationsByEmail } from 'test/integration/graphql/utils/seed-workspace-invitation.util';
import { sendInvitations } from 'test/integration/graphql/suites/user-session/utils/send-invitations.util';
import { deleteOneSsoIdentityProvider } from 'test/integration/metadata/suites/sso-identity-provider/utils/delete-one-sso-identity-provider.util';
import { generateSelfSignedSamlCredentials } from 'test/integration/saml-callback/utils/generate-self-signed-saml-credentials.util';
import { SSO_TEST_PROTOCOLS } from 'test/integration/sso/constants/sso-test-protocols.constant';
import { buildLocalSsoTestProtocols } from 'test/integration/sso/utils/build-local-sso-test-protocols.util';
import { deleteSsoUser } from 'test/integration/sso/utils/delete-sso-user.util';
import { exchangeLoginToken } from 'test/integration/sso/utils/exchange-login-token.util';
import { getSsoTestIdentityProvider } from 'test/integration/sso/utils/get-sso-test-identity-provider.util';
import { openLocalOidcIssuer } from 'test/integration/sso/utils/open-local-oidc-issuer.util';
import { type LocalOidcIssuer } from 'test/integration/sso/utils/start-local-oidc-issuer.util';
import { updateConfigVariable } from 'test/integration/twenty-config/utils/update-config-variable.util';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { getDomainFromEmailOrThrow } from 'src/utils/get-domain-from-email-or-throw';

const LOCAL_NEWCOMER_EMAIL = 'newcomer@sso-sign-up.dev';
const NEWCOMER_GIVEN_NAME = 'Sso';
const NEWCOMER_FAMILY_NAME = 'Newcomer';

// Twenty reads only the email from a SAML assertion
const NEWCOMER_NAMES_BY_PROTOCOL = {
  OIDC: { firstName: NEWCOMER_GIVEN_NAME, lastName: NEWCOMER_FAMILY_NAME },
  SAML: { firstName: '', lastName: '' },
};

type NewcomerSignUp = {
  name: string;
  protocol: 'OIDC' | 'SAML';
  newcomerEmail: string;
  coversRuleVariations: boolean;
  createIdentityProvider: () => Promise<string>;
  signInAsNewcomer: (args: {
    identityProviderId: string;
    workspaceInviteHash?: string;
  }) => Promise<URL>;
};

const setEmailVerificationRequired = (value: boolean) =>
  updateConfigVariable({
    input: { key: 'IS_EMAIL_VERIFICATION_REQUIRED', value },
  });

describe('SSO sign-up should succeed', () => {
  const testIdentityProvider = getSsoTestIdentityProvider();
  let localOidcIssuer: LocalOidcIssuer;

  // Rule variations run on local identity providers; one sign-up per protocol
  // on the test identity provider checks Twenty accepts a real provider's newcomer
  const newcomerSignUps: NewcomerSignUp[] = [
    ...buildLocalSsoTestProtocols({
      getLocalOidcIssuer: () => localOidcIssuer,
      samlCredentials: generateSelfSignedSamlCredentials(),
    }).map(({ protocol, createIdentityProvider, signIn }): NewcomerSignUp => ({
      name: `${protocol} on a local identity provider`,
      protocol,
      newcomerEmail: LOCAL_NEWCOMER_EMAIL,
      coversRuleVariations: true,
      createIdentityProvider: () => createIdentityProvider(),
      signInAsNewcomer: ({ identityProviderId, workspaceInviteHash }) =>
        signIn({
          identityProviderId,
          workspaceInviteHash,
          email: LOCAL_NEWCOMER_EMAIL,
          givenName: NEWCOMER_GIVEN_NAME,
          familyName: NEWCOMER_FAMILY_NAME,
        }),
    })),
    ...SSO_TEST_PROTOCOLS.map(
      ({ protocol, createTestIdentityProvider, signIn }): NewcomerSignUp => ({
        name: `${protocol} on the test identity provider`,
        protocol,
        newcomerEmail: testIdentityProvider.newcomer.username,
        coversRuleVariations: false,
        createIdentityProvider: () => createTestIdentityProvider(),
        signInAsNewcomer: ({ identityProviderId, workspaceInviteHash }) =>
          signIn({
            identityProviderId,
            workspaceInviteHash,
            username: testIdentityProvider.newcomer.username,
            password: testIdentityProvider.newcomer.password,
          }),
      }),
    ),
  ];

  beforeAll(async () => {
    localOidcIssuer = await openLocalOidcIssuer();
  });

  afterAll(async () => {
    await localOidcIssuer.close();
  });

  describe.each(newcomerSignUps)(
    '$name',
    ({
      protocol,
      newcomerEmail,
      coversRuleVariations,
      createIdentityProvider,
      signInAsNewcomer: signInAsNewcomerWithIdentityProvider,
    }) => {
      let identityProviderId: string;
      let newcomerAccessToken: string | undefined;
      let approvedAccessDomainId: string | undefined;
      let isEmailVerificationRequired = false;

      const signInAsNewcomer = (workspaceInviteHash?: string) =>
        signInAsNewcomerWithIdentityProvider({
          identityProviderId,
          workspaceInviteHash,
        });

      const signUpAsNewcomer = async (workspaceInviteHash?: string) => {
        const verifyUrl = await signInAsNewcomer(workspaceInviteHash);

        expect(verifyUrl.searchParams.get('errorMessage')).toBeNull();

        newcomerAccessToken = await exchangeLoginToken(verifyUrl);

        assertIsDefinedOrThrow(newcomerAccessToken);

        const { data } = await getCurrentUser({
          accessToken: newcomerAccessToken,
          expectToFail: false,
        });

        return data.currentUser;
      };

      const expectNewcomerInApple = (
        currentUser: Awaited<ReturnType<typeof signUpAsNewcomer>>,
      ) =>
        expect(currentUser).toMatchObject({
          email: newcomerEmail,
          ...NEWCOMER_NAMES_BY_PROTOCOL[protocol],
          isEmailVerified: true,
          currentWorkspace: { id: SEED_APPLE_WORKSPACE_ID },
        });

      beforeAll(async () => {
        identityProviderId = await createIdentityProvider();
      });

      afterEach(async () => {
        if (isEmailVerificationRequired) {
          await setEmailVerificationRequired(false);
          isEmailVerificationRequired = false;
        }

        if (isDefined(approvedAccessDomainId)) {
          await deleteApprovedAccessDomain({
            input: { id: approvedAccessDomainId },
            expectToFail: false,
          });
          approvedAccessDomainId = undefined;
        }

        await clearApprovedAccessDomainValidationEmailThrottle(
          SEED_APPLE_WORKSPACE_ID,
        );

        await clearInvitationSendingThrottle({ email: newcomerEmail });

        await deleteWorkspaceInvitationsByEmail({ email: newcomerEmail });

        // Runs last so an unreachable identity provider can't skip the steps above
        const accessToken =
          newcomerAccessToken ??
          (await exchangeLoginToken(await signInAsNewcomer()));

        if (isDefined(accessToken)) {
          await deleteSsoUser({ accessToken });
        }

        newcomerAccessToken = undefined;
      });

      afterAll(async () => {
        await deleteOneSsoIdentityProvider({
          identityProviderId,
          expectToFail: false,
        });
      });

      it('should sign a newcomer up through a personal invitation', async () => {
        await sendInvitations({
          input: { emails: [newcomerEmail] },
          expectToFail: false,
        });

        expectNewcomerInApple(await signUpAsNewcomer());
      });

      if (!coversRuleVariations) {
        return;
      }

      it('should sign a newcomer up through the public invite link', async () => {
        const { data } = await findCurrentWorkspaceInviteHash({});
        const inviteHash = data.currentWorkspace.inviteHash;

        assertIsDefinedOrThrow(inviteHash);

        expectNewcomerInApple(await signUpAsNewcomer(inviteHash));
      });

      it('should sign a newcomer up through an approved access domain', async () => {
        await setEmailVerificationRequired(true);
        isEmailVerificationRequired = true;

        const { data } = await createApprovedAccessDomain({
          input: {
            domain: getDomainFromEmailOrThrow(newcomerEmail),
            email: newcomerEmail,
          },
          expectToFail: false,
        });

        approvedAccessDomainId = data.createApprovedAccessDomain.id;

        // Validating needs the token Twenty emails, which integration tests can't read
        await globalThis.testDataSource.query(
          `UPDATE core."approvedAccessDomain" SET "isValidated" = true WHERE "id" = $1`,
          [approvedAccessDomainId],
        );

        expectNewcomerInApple(await signUpAsNewcomer());
      });
    },
  );
});
