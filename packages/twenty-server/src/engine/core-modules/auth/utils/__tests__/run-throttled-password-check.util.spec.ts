import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import {
  type PasswordCheckRateLimit,
  runThrottledPasswordCheck,
} from 'src/engine/core-modules/auth/utils/run-throttled-password-check.util';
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
    tokenBucketThrottleOrThrow: async (
      key: string,
      tokensToConsume: number,
      maxTokens: number,
    ) => {
      const usedTokens = usedTokensByKey.get(key) ?? 0;

      if (usedTokens + tokensToConsume > maxTokens) {
        throw new ThrottlerException(
          'Limit reached',
          ThrottlerExceptionCode.LIMIT_REACHED,
        );
      }

      usedTokensByKey.set(key, usedTokens + tokensToConsume);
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

const unknownUser = async () => {
  throw new AuthException('User not found', AuthExceptionCode.USER_NOT_FOUND);
};

describe('runThrottledPasswordCheck', () => {
  it('refuses attempts on an email past its limit before checking the password, whatever the casing or client IP', async () => {
    const throttlerService = createInMemoryThrottler();
    const emailVariants = [
      'victim@example.com',
      'Victim@Example.com',
      ' VICTIM@example.com ',
    ];

    for (const [index, email] of emailVariants.entries()) {
      await expect(
        runThrottledPasswordCheck({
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
      runThrottledPasswordCheck({
        throttlerService,
        email: 'victim@example.com',
        clientIp: '10.0.0.9',
        rateLimit: RATE_LIMIT,
        checkPassword,
      }),
    ).rejects.toMatchObject({ code: ThrottlerExceptionCode.LIMIT_REACHED });
    expect(checkPassword).not.toHaveBeenCalled();
  });

  it('throttles an unknown email exactly like a known one', async () => {
    const throttlerService = createInMemoryThrottler();
    const attempt = (email: string, checkPassword: () => Promise<never>) =>
      runThrottledPasswordCheck({
        throttlerService,
        email,
        clientIp: undefined,
        rateLimit: RATE_LIMIT,
        checkPassword,
      });

    for (let index = 0; index < RATE_LIMIT.perEmailLimit; index++) {
      await expect(attempt('known@example.com', wrongPassword)).rejects.toThrow(
        AuthException,
      );
      await expect(attempt('unknown@example.com', unknownUser)).rejects.toThrow(
        AuthException,
      );
    }

    const [knownError, unknownError] = await Promise.all([
      attempt('known@example.com', wrongPassword).catch((error) => error),
      attempt('unknown@example.com', unknownUser).catch((error) => error),
    ]);

    expect(knownError).toBeInstanceOf(ThrottlerException);
    expect(unknownError).toBeInstanceOf(ThrottlerException);
    expect(unknownError.message).toBe(knownError.message);
    expect(unknownError.userFriendlyMessage).toEqual(
      knownError.userFriendlyMessage,
    );
  });

  it('refuses attempts from a client IP past its limit across emails', async () => {
    const throttlerService = createInMemoryThrottler();

    for (let index = 0; index < RATE_LIMIT.perIpLimit; index++) {
      await expect(
        runThrottledPasswordCheck({
          throttlerService,
          email: `user-${index}@example.com`,
          clientIp: '203.0.113.7',
          rateLimit: RATE_LIMIT,
          checkPassword: wrongPassword,
        }),
      ).rejects.toThrow(AuthException);
    }

    await expect(
      runThrottledPasswordCheck({
        throttlerService,
        email: 'someone-else@example.com',
        clientIp: '203.0.113.7',
        rateLimit: RATE_LIMIT,
        checkPassword: wrongPassword,
      }),
    ).rejects.toMatchObject({ code: ThrottlerExceptionCode.LIMIT_REACHED });

    await expect(
      runThrottledPasswordCheck({
        throttlerService,
        email: 'someone-else@example.com',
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
        runThrottledPasswordCheck({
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
