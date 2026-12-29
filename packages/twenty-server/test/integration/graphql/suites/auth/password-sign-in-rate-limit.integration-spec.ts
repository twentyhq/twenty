import { randomUUID } from 'node:crypto';

import IORedis from 'ioredis';
import { deleteUser } from 'test/integration/graphql/utils/delete-user.util';
import { signInOperationFactory } from 'test/integration/graphql/utils/sign-in-operation-factory.util';
import { signUpInWorkspaceAndGetAccessToken } from 'test/integration/graphql/utils/sign-up-in-workspace-and-get-access-token.util';
import { updatePasswordViaResetTokenOperationFactory } from 'test/integration/graphql/utils/update-password-via-reset-token-operation-factory.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { PASSWORD_SIGN_IN_RATE_LIMIT } from 'src/engine/core-modules/auth/constants/password-sign-in-rate-limit.constant';
import { type PasswordSignInThrottlerService } from 'src/engine/core-modules/auth/services/password-sign-in-throttler.service';
import { type ResetPasswordService } from 'src/engine/core-modules/auth/services/reset-password.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { TOKEN_BUCKET_THROTTLE_KEY_PREFIX } from 'src/engine/core-modules/throttler/constants/token-bucket-throttle-key-prefix.constant';
import { ThrottlerExceptionCode } from 'src/engine/core-modules/throttler/throttler.exception';

const PASSWORD = 'Rate-limited-1';
const NEW_PASSWORD = 'Rate-limited-2';

const { perEmailAndIpLimit, perEmailLimit } = PASSWORD_SIGN_IN_RATE_LIMIT;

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

const signInAndGetErrorSubCode = async ({
  email,
  password,
}: {
  email: string;
  password: string;
}) => {
  const response = await makeMetadataApiRequest(
    signInOperationFactory({ email, password }),
    null,
  );

  return response.body.errors?.[0].extensions.subCode;
};

const resetPassword = async ({
  email,
  newPassword,
}: {
  email: string;
  newPassword: string;
}) => {
  const resetPasswordService = getAppProviderByClassName<ResetPasswordService>(
    'ResetPasswordService',
  );
  const generationResult =
    await resetPasswordService.generatePasswordResetToken(email);

  if (generationResult.status !== 'TOKEN_GENERATED') {
    throw new Error(`No password reset token: ${generationResult.status}`);
  }

  const { resetToken, user } = generationResult;

  await resetPasswordService.rotatePasswordResetToken({
    userId: user.id,
    resetToken,
  });

  return makeMetadataApiRequest(
    updatePasswordViaResetTokenOperationFactory({
      passwordResetToken: resetToken.passwordResetToken,
      newPassword,
    }),
    null,
  );
};

describe('Password sign-in rate limiting (integration)', () => {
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
        expect(
          await signInAndGetErrorSubCode({ email, password: 'wrong-password' }),
        ).toBe('FORBIDDEN_EXCEPTION');
      }

      expect(
        await signInAndGetErrorSubCode({ email, password: PASSWORD }),
      ).toBe(ThrottlerExceptionCode.LIMIT_REACHED);

      const resetResponse = await resetPassword({
        email,
        newPassword: NEW_PASSWORD,
      });

      expect(resetResponse.body.errors).toBeUndefined();
      expect(
        await signInAndGetErrorSubCode({ email, password: NEW_PASSWORD }),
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
