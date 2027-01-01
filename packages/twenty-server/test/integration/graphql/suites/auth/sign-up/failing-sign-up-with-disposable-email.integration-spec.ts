import { randomUUID } from 'node:crypto';

import { googleIdentityHandlers } from 'test/integration/google/mocks/google-identity-handlers.util';
import { googleTokenHandlers } from 'test/integration/google/mocks/google-token-handlers.util';
import { completeGoogleSignIn } from 'test/integration/graphql/utils/complete-google-sign-in.util';
import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import {
  deleteWorkspaceInvitationsByEmail,
  seedWorkspaceInvitation,
} from 'test/integration/graphql/utils/seed-workspace-invitation.util';
import { signUpInWorkspace } from 'test/integration/graphql/utils/sign-up-in-workspace.util';
import { signUp } from 'test/integration/graphql/utils/sign-up.util';
import { deleteUserByEmail } from 'test/integration/saml-callback/utils/account-state-sql.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { setupHttpMock } from 'test/integration/utils/http-mock.util';
import { mockConfigVariables } from 'test/integration/utils/mock-config-variables.util';
import { AppPath } from 'twenty-shared/types';

import { UserEntity } from 'src/engine/core-modules/user/user.entity';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const EMAIL = `disposable-sign-up-${randomUUID()}@mailinator.com`;
const PASSWORD = 'Test123!@#';
const ONE_HOUR_IN_MS = 60 * 60 * 1000;

describe('Sign up with a disposable email should fail when the blocklist is enabled', () => {
  setupHttpMock(...googleTokenHandlers(), ...googleIdentityHandlers(EMAIL));

  const expectNoUserCreated = async () =>
    expect(
      await getCoreRepository<UserEntity>(UserEntity).countBy({ email: EMAIL }),
    ).toBe(0);

  beforeEach(() => {
    mockConfigVariables({ IS_DISPOSABLE_EMAIL_BLOCKLIST_ENABLED: true });
  });

  afterEach(async () => {
    jest.restoreAllMocks();

    await deleteWorkspaceInvitationsByEmail({ email: EMAIL });
    await deleteUserByEmail(EMAIL);
  });

  it('when signing up with a password', async () => {
    const { errors } = await signUp({
      input: { email: EMAIL, password: PASSWORD },
      expectToFail: true,
    });

    expectOneNotInternalServerErrorSnapshot({ errors });
    await expectNoUserCreated();
  });

  it('when accepting a personal invitation', async () => {
    const workspacePersonalInviteToken = randomUUID();

    await seedWorkspaceInvitation({
      email: EMAIL,
      value: workspacePersonalInviteToken,
      expiresAt: new Date(Date.now() + ONE_HOUR_IN_MS),
    });

    const { errors } = await signUpInWorkspace({
      input: {
        email: EMAIL,
        password: PASSWORD,
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        workspacePersonalInviteToken,
      },
      expectToFail: true,
    });

    expectOneNotInternalServerErrorSnapshot({ errors });
    await expectNoUserCreated();
  });

  it('when signing up with Google, sending the user back to the sign-in page with the reason', async () => {
    const location = new URL(await completeGoogleSignIn({}));

    expect(location.pathname).toBe(AppPath.SignInUp);
    expect(location.searchParams.get('errorMessage')).toBe(
      'Temporary email addresses are not accepted. Use another email address.',
    );
    await expectNoUserCreated();
  });
});
