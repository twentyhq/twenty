import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import {
  type PasswordCheckRateLimit,
  runThrottledPasswordCheckOrThrow,
} from 'src/engine/core-modules/auth/utils/run-throttled-password-check-or-throw.util';
import {
  ThrottlerException,
  ThrottlerExceptionCode,
} from 'src/engine/core-modules/throttler/throttler.exception';

const RATE_LIMIT: PasswordCheckRateLimit = {
  perEmailLimit: 3,
  perIpLimit: 5,
  windowMs: 60_000,
};

const createInMemoryThrottler = () => {
  const usedTokensByKey = new Map<string, number>();

  return {
    tryConsumeTokenBuckets: async ({
      buckets,
      tokensToConsume,
    }: {
      buckets: { key: string; burst: number }[];
      tokensToConsume: number;
      allowPartial: boolean;
    }): Promise<[number, number, number]> => {
      const exhaustedIndex = buckets.findIndex(
        ({ key, burst }) =>
          (usedTokensByKey.get(key) ?? 0) + tokensToConsume > burst,
      );

      if (exhaustedIndex !== -1) {
        return [0, exhaustedIndex + 1, 0];
      }

      for (const { key } of buckets) {
        usedTokensByKey.set(
          key,
          (usedTokensByKey.get(key) ?? 0) + tokensToConsume,
        );
      }

      return [tokensToConsume, 0, 0];
    },
    tokenBucketRefund: async ({
      key,
      tokensToRefund,
    }: {
      key: string;
      tokensToRefund: number;
      maxTokens: number;
    }) => {
      usedTokensByKey.set(
        key,
        Math.max(0, (usedTokensByKey.get(key) ?? 0) - tokensToRefund),
      );
    },
  };
};

const wrongPassword = async () => {
  throw new AuthException(
    'Wrong password',
    AuthExceptionCode.FORBIDDEN_EXCEPTION,
  );
};

describe('runThrottledPasswordCheckOrThrow', () => {
  it('refuses attempts on an email past its limit before checking the password, whatever the casing or client IP', async () => {
    const throttlerService = createInMemoryThrottler();
    const emailVariants = [
      'victim@example.com',
      'Victim@Example.com',
      ' VICTIM@example.com ',
    ];

    for (const [index, email] of emailVariants.entries()) {
      await expect(
        runThrottledPasswordCheckOrThrow({
          throttlerService,
          email,
          clientIp: `10.0.0.${index}`,
          rateLimit: RATE_LIMIT,
          checkPassword: wrongPassword,
        }),
      ).rejects.toMatchObject({ code: AuthExceptionCode.FORBIDDEN_EXCEPTION });
    }

    const checkPassword = jest.fn();

    await expect(
      runThrottledPasswordCheckOrThrow({
        throttlerService,
        email: 'victim@example.com',
        clientIp: '10.0.0.9',
        rateLimit: RATE_LIMIT,
        checkPassword,
      }),
    ).rejects.toMatchObject({ code: ThrottlerExceptionCode.LIMIT_REACHED });
    expect(checkPassword).not.toHaveBeenCalled();
  });

  it('refuses attempts from a client IP past its limit across emails', async () => {
    const throttlerService = createInMemoryThrottler();

    for (let index = 0; index < RATE_LIMIT.perIpLimit; index++) {
      await expect(
        runThrottledPasswordCheckOrThrow({
          throttlerService,
          email: `user-${index}@example.com`,
          clientIp: '203.0.113.7',
          rateLimit: RATE_LIMIT,
          checkPassword: wrongPassword,
        }),
      ).rejects.toThrow(AuthException);
    }

    await expect(
      runThrottledPasswordCheckOrThrow({
        throttlerService,
        email: 'someone-else@example.com',
        clientIp: '203.0.113.7',
        rateLimit: RATE_LIMIT,
        checkPassword: wrongPassword,
      }),
    ).rejects.toMatchObject({ code: ThrottlerExceptionCode.LIMIT_REACHED });

    await expect(
      runThrottledPasswordCheckOrThrow({
        throttlerService,
        email: 'someone-else@example.com',
        clientIp: '198.51.100.1',
        rateLimit: RATE_LIMIT,
        checkPassword: async () => 'signed-in',
      }),
    ).resolves.toBe('signed-in');
  });

  it('does not spend an email budget on attempts refused by the client IP limit', async () => {
    const throttlerService = createInMemoryThrottler();

    for (let index = 0; index < RATE_LIMIT.perIpLimit; index++) {
      await expect(
        runThrottledPasswordCheckOrThrow({
          throttlerService,
          email: `user-${index}@example.com`,
          clientIp: '203.0.113.7',
          rateLimit: RATE_LIMIT,
          checkPassword: wrongPassword,
        }),
      ).rejects.toThrow(AuthException);
    }

    for (let index = 0; index < RATE_LIMIT.perEmailLimit; index++) {
      await expect(
        runThrottledPasswordCheckOrThrow({
          throttlerService,
          email: 'victim@example.com',
          clientIp: '203.0.113.7',
          rateLimit: RATE_LIMIT,
          checkPassword: wrongPassword,
        }),
      ).rejects.toThrow(ThrottlerException);
    }

    await expect(
      runThrottledPasswordCheckOrThrow({
        throttlerService,
        email: 'victim@example.com',
        clientIp: '198.51.100.1',
        rateLimit: RATE_LIMIT,
        checkPassword: async () => 'signed-in',
      }),
    ).resolves.toBe('signed-in');
  });

  it('does not count successful checks', async () => {
    const throttlerService = createInMemoryThrottler();

    for (let index = 0; index < RATE_LIMIT.perEmailLimit * 2; index++) {
      await expect(
        runThrottledPasswordCheckOrThrow({
          throttlerService,
          email: 'user@example.com',
          clientIp: '203.0.113.7',
          rateLimit: RATE_LIMIT,
          checkPassword: async () => 'signed-in',
        }),
      ).resolves.toBe('signed-in');
    }
  });
});
