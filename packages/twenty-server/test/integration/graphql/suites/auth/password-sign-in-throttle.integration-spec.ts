import { randomUUID } from 'node:crypto';

import { buildAppleWorkspaceOrigin } from 'test/integration/graphql/utils/build-apple-workspace-origin.util';
import { clearPasswordSignInThrottle } from 'test/integration/graphql/utils/clear-password-sign-in-throttle.util';
import { getLoginTokenFromCredentialsQueryFactory } from 'test/integration/graphql/utils/get-login-token-from-credentials.query-factory.util';
import { signInOperationFactory } from 'test/integration/graphql/utils/sign-in-operation-factory.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';

import { PASSWORD_SIGN_IN_RATE_LIMIT_MAX } from 'src/engine/core-modules/auth/constants/password-sign-in-rate-limit.constant';

const SEEDED_EMAIL = 'tim@apple.dev';
const SEEDED_PASSWORD = 'tim@apple.dev';

const getLoginTokenFromCredentials = ({
  email,
  password,
}: {
  email: string;
  password: string;
}) =>
  makeMetadataApiRequest(
    getLoginTokenFromCredentialsQueryFactory({
      email,
      password,
      origin: buildAppleWorkspaceOrigin(),
    }),
    null,
  );

describe('password sign-in throttle (integration)', () => {
  const unknownEmail = `password-sign-in-throttle-${randomUUID()}@example.com`;

  beforeAll(async () => {
    await clearPasswordSignInThrottle({ email: SEEDED_EMAIL });
  });

  afterAll(async () => {
    await clearPasswordSignInThrottle({ email: unknownEmail });
    await clearPasswordSignInThrottle({ email: SEEDED_EMAIL });
  });

  it('should reject password sign-in once the attempts for an email are exhausted', async () => {
    for (
      let attempt = 0;
      attempt < PASSWORD_SIGN_IN_RATE_LIMIT_MAX;
      attempt++
    ) {
      const response = await getLoginTokenFromCredentials({
        email: unknownEmail,
        password: 'wrong-password',
      });

      expect(response.body.errors?.[0]?.extensions?.subCode).not.toBe(
        'LIMIT_REACHED',
      );
    }

    const throttledLoginTokenResponse = await getLoginTokenFromCredentials({
      email: unknownEmail.toUpperCase(),
      password: 'wrong-password',
    });

    expect(throttledLoginTokenResponse.body.errors?.[0]?.extensions).toEqual(
      expect.objectContaining({
        code: 'BAD_USER_INPUT',
        subCode: 'LIMIT_REACHED',
      }),
    );

    const throttledSignInResponse = await makeMetadataApiRequest(
      signInOperationFactory({
        email: unknownEmail,
        password: 'wrong-password',
      }),
      null,
    );

    expect(throttledSignInResponse.body.errors?.[0]?.extensions).toEqual(
      expect.objectContaining({
        code: 'BAD_USER_INPUT',
        subCode: 'LIMIT_REACHED',
      }),
    );
  });

  it('should not count successful sign-ins against the limit', async () => {
    for (
      let attempt = 0;
      attempt <= PASSWORD_SIGN_IN_RATE_LIMIT_MAX;
      attempt++
    ) {
      const response = await getLoginTokenFromCredentials({
        email: SEEDED_EMAIL,
        password: SEEDED_PASSWORD,
      });

      expect(response.body.errors).toBeUndefined();
    }
  });
});
