import { randomUUID } from 'node:crypto';

import { googleIdentityHandlers } from 'test/integration/google/mocks/google-identity-handlers.util';
import { googleTokenHandlers } from 'test/integration/google/mocks/google-token-handlers.util';
import { completeGoogleSignIn } from 'test/integration/graphql/utils/complete-google-sign-in.util';
import { signUp } from 'test/integration/graphql/utils/sign-up.util';
import { deleteUserByEmail } from 'test/integration/saml-callback/utils/account-state-sql.util';
import { setupHttpMock } from 'test/integration/utils/http-mock.util';
import { mockConfigVariables } from 'test/integration/utils/mock-config-variables.util';

const DISPOSABLE_EMAIL = `disposable-sign-up-${randomUUID()}@mailinator.com`;
const ORDINARY_EMAIL = `ordinary-sign-up-${randomUUID()}@example.com`;

const expectSignUpAccepted = async (email: string) => {
  const { data } = await signUp({
    input: { email, password: 'Test123!@#' },
    expectToFail: false,
  });

  expect(data.signUp.tokens.accessOrWorkspaceAgnosticToken.token).toBeDefined();
};

describe('Disposable email blocklist (integration)', () => {
  setupHttpMock(
    ...googleTokenHandlers(),
    ...googleIdentityHandlers(DISPOSABLE_EMAIL),
  );

  afterEach(async () => {
    jest.restoreAllMocks();

    await deleteUserByEmail(DISPOSABLE_EMAIL);
    await deleteUserByEmail(ORDINARY_EMAIL);
  });

  it('accepts a disposable email when the blocklist is left off', async () => {
    await expectSignUpAccepted(DISPOSABLE_EMAIL);
  });

  it('accepts an ordinary email when the blocklist is enabled', async () => {
    mockConfigVariables({ IS_DISPOSABLE_EMAIL_BLOCKLIST_ENABLED: true });

    await expectSignUpAccepted(ORDINARY_EMAIL);
  });

  it('still signs in an existing user with a disposable email when the blocklist is enabled', async () => {
    await expectSignUpAccepted(DISPOSABLE_EMAIL);

    mockConfigVariables({ IS_DISPOSABLE_EMAIL_BLOCKLIST_ENABLED: true });

    expect(await completeGoogleSignIn({})).toContain('ssoExchangeToken=');
  });
});
