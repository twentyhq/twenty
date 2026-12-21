import { randomUUID } from 'node:crypto';

import IORedis from 'ioredis';
import { signInOperationFactory } from 'test/integration/graphql/utils/sign-in-operation-factory.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';

import { PasswordSignInThrottlerService } from 'src/engine/core-modules/auth/services/password-sign-in-throttler.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { TOKEN_BUCKET_THROTTLE_KEY_PREFIX } from 'src/engine/core-modules/throttler/constants/token-bucket-throttle-key-prefix.constant';
import { ThrottlerExceptionCode } from 'src/engine/core-modules/throttler/throttler.exception';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

const CLIENT_IP = '203.0.113.7';
const OTHER_CLIENT_IP = '198.51.100.1';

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

describe('Password sign-in rate limiting (integration)', () => {
  let email: string;
  let passwordSignInThrottlerService: PasswordSignInThrottlerService;
  let perEmailAndIpLimit: number;
  let perEmailLimit: number;

  const failToSignInFrom = (clientIp: string) =>
    passwordSignInThrottlerService.runPasswordCheckOrThrow({
      email,
      clientIp,
      checkPassword: () => Promise.reject(new Error('Wrong password')),
    });

  const useUpEmailLimitFrom = async (clientIp: string) => {
    for (let attempt = 0; attempt < perEmailAndIpLimit; attempt++) {
      await expect(failToSignInFrom(clientIp)).rejects.toThrow(
        'Wrong password',
      );
    }
  };

  beforeAll(() => {
    const twentyConfigService = global.app.get(TwentyConfigService, {
      strict: false,
    });

    passwordSignInThrottlerService = global.app.get(
      PasswordSignInThrottlerService,
      { strict: false },
    );
    perEmailAndIpLimit = twentyConfigService.get(
      'PASSWORD_SIGN_IN_RATE_LIMITING_PER_EMAIL_AND_IP_LIMIT',
    );
    perEmailLimit = twentyConfigService.get(
      'PASSWORD_SIGN_IN_RATE_LIMITING_PER_EMAIL_LIMIT',
    );
  });

  beforeEach(async () => {
    email = `password-sign-in-rate-limit-${randomUUID()}@example.com`;

    await clearPasswordSignInRateLimits();
  });

  afterAll(clearPasswordSignInRateLimits);

  it('refuses signIn once a client has used up its attempts on an email', async () => {
    const signIn = async () => {
      const response = await makeMetadataApiRequest(
        signInOperationFactory({ email, password: 'wrong-password' }),
        null,
      );

      return response.body.errors[0].extensions.subCode;
    };

    for (let attempt = 0; attempt < perEmailAndIpLimit; attempt++) {
      expect(await signIn()).not.toBe(ThrottlerExceptionCode.LIMIT_REACHED);
    }

    expect(await signIn()).toBe(ThrottlerExceptionCode.LIMIT_REACHED);
  });

  it('does not charge refused attempts to the other clients of an email', async () => {
    await useUpEmailLimitFrom(CLIENT_IP);

    for (let attempt = 0; attempt < perEmailLimit; attempt++) {
      await expect(failToSignInFrom(CLIENT_IP)).rejects.toMatchObject({
        code: ThrottlerExceptionCode.LIMIT_REACHED,
      });
    }

    await useUpEmailLimitFrom(OTHER_CLIENT_IP);
  });

  it('gives a client its attempts back once the email buckets are refilled', async () => {
    await useUpEmailLimitFrom(CLIENT_IP);
    await expect(failToSignInFrom(CLIENT_IP)).rejects.toMatchObject({
      code: ThrottlerExceptionCode.LIMIT_REACHED,
    });

    await passwordSignInThrottlerService.refillEmailBuckets({
      email,
      clientIp: CLIENT_IP,
    });

    await useUpEmailLimitFrom(CLIENT_IP);
  });
});
