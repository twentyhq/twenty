import { createHash, randomUUID } from 'node:crypto';

import gql from 'graphql-tag';
import IORedis from 'ioredis';
import { deleteUser } from 'test/integration/graphql/utils/delete-user.util';
import { signInOperationFactory } from 'test/integration/graphql/utils/sign-in-operation-factory.util';
import { signUpInWorkspaceAndGetAccessToken } from 'test/integration/graphql/utils/sign-up-in-workspace-and-get-access-token.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { AppTokenType } from 'src/engine/core-modules/app-token/app-token.entity';
import { type PasswordSignInThrottlerService } from 'src/engine/core-modules/auth/services/password-sign-in-throttler.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { TOKEN_BUCKET_THROTTLE_KEY_PREFIX } from 'src/engine/core-modules/throttler/constants/token-bucket-throttle-key-prefix.constant';
import { ThrottlerExceptionCode } from 'src/engine/core-modules/throttler/throttler.exception';
import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

const PASSWORD = 'Rate-limited-1';
const NEW_PASSWORD = 'Rate-limited-2';

const clearPasswordSignInRateLimits = async () => {
  const redis = new IORedis(process.env.REDIS_URL ?? 'redis://localhost:6379');

  try {
    const keys = await redis.keys(
      `${CacheStorageNamespace.IntegrationTests}:${CacheStorageNamespace.EngineWorkspace}:${TOKEN_BUCKET_THROTTLE_KEY_PREFIX}:{password-sign-in}:*`,
    );

    if (keys.length > 0) {
      await redis.del(...keys);
    }
  } finally {
    redis.disconnect();
  }
};

const signInAndGetErrorSubCode = async (email: string, password: string) => {
  const response = await makeMetadataApiRequest(
    signInOperationFactory({ email, password }),
    null,
  );

  return response.body.errors?.[0].extensions.subCode;
};

const resetPassword = async (email: string, newPassword: string) => {
  const passwordResetToken = randomUUID();

  await testDataSource.query(
    `INSERT INTO core."appToken" ("userId", "type", "value", "expiresAt")
     SELECT id, $2, $3, now() + interval '5 minutes' FROM core."user" WHERE email = $1`,
    [
      email,
      AppTokenType.PasswordResetToken,
      createHash('sha256').update(passwordResetToken).digest('hex'),
    ],
  );

  return makeMetadataApiRequest(
    {
      query: gql`
        mutation UpdatePasswordViaResetToken(
          $passwordResetToken: String!
          $newPassword: String!
        ) {
          updatePasswordViaResetToken(
            passwordResetToken: $passwordResetToken
            newPassword: $newPassword
          ) {
            success
          }
        }
      `,
      variables: { passwordResetToken, newPassword },
    },
    null,
  );
};

describe('Password sign-in rate limiting (integration)', () => {
  let perEmailAndIpLimit: number;
  let perEmailLimit: number;

  beforeAll(() => {
    const twentyConfigService = getAppProviderByClassName<TwentyConfigService>(
      'TwentyConfigService',
    );

    perEmailAndIpLimit = twentyConfigService.get(
      'PASSWORD_SIGN_IN_RATE_LIMITING_PER_EMAIL_AND_IP_LIMIT',
    );
    perEmailLimit = twentyConfigService.get(
      'PASSWORD_SIGN_IN_RATE_LIMITING_PER_EMAIL_LIMIT',
    );
  });

  beforeEach(clearPasswordSignInRateLimits);

  afterAll(clearPasswordSignInRateLimits);

  it('refuses signIn past the limit until the password is reset', async () => {
    const email = `password-sign-in-rate-limit-${randomUUID()}@example.com`;
    const accessToken = await signUpInWorkspaceAndGetAccessToken(
      email,
      PASSWORD,
    );

    try {
      for (let attempt = 0; attempt < perEmailAndIpLimit; attempt++) {
        expect(await signInAndGetErrorSubCode(email, 'wrong-password')).toBe(
          'FORBIDDEN_EXCEPTION',
        );
      }

      expect(await signInAndGetErrorSubCode(email, PASSWORD)).toBe(
        ThrottlerExceptionCode.LIMIT_REACHED,
      );

      const resetResponse = await resetPassword(email, NEW_PASSWORD);

      expect(resetResponse.body.errors).toBeUndefined();
      expect(
        await signInAndGetErrorSubCode(email, NEW_PASSWORD),
      ).toBeUndefined();
    } finally {
      await deleteUser({ accessToken, expectToFail: false });
    }
  });

  it('does not charge refused attempts to the other clients of an email', async () => {
    const passwordSignInThrottlerService =
      getAppProviderByClassName<PasswordSignInThrottlerService>(
        'PasswordSignInThrottlerService',
      );
    const email = `password-sign-in-rate-limit-${randomUUID()}@example.com`;

    const failToSignInFrom = (clientIp: string) =>
      passwordSignInThrottlerService.runSignInAttemptOrThrow({
        email,
        clientIp,
        attemptSignIn: () => Promise.reject(new Error('Wrong password')),
      });

    for (let attempt = 0; attempt < perEmailAndIpLimit; attempt++) {
      await expect(failToSignInFrom('203.0.113.7')).rejects.toThrow(
        'Wrong password',
      );
    }

    for (let attempt = 0; attempt < perEmailLimit; attempt++) {
      await expect(failToSignInFrom('203.0.113.7')).rejects.toMatchObject({
        code: ThrottlerExceptionCode.LIMIT_REACHED,
      });
    }

    await expect(failToSignInFrom('198.51.100.1')).rejects.toThrow(
      'Wrong password',
    );
  });
});
