import { isNonEmptyString } from '@sniptt/guards';

import {
  ThrottlerException,
  ThrottlerExceptionCode,
} from 'src/engine/core-modules/throttler/throttler.exception';
import { type ThrottlerService } from 'src/engine/core-modules/throttler/throttler.service';

export type PasswordCheckRateLimit = {
  perEmailLimit: number;
  perIpLimit: number;
  windowMs: number;
};

export const runThrottledPasswordCheckOrThrow = async <TResult>({
  throttlerService,
  email,
  clientIp,
  rateLimit,
  checkPassword,
}: {
  throttlerService: Pick<
    ThrottlerService,
    'tryConsumeTokenBuckets' | 'tokenBucketRefund'
  >;
  email: string;
  clientIp: string | undefined;
  rateLimit: PasswordCheckRateLimit;
  checkPassword: () => Promise<TResult>;
}): Promise<TResult> => {
  const buckets = [
    {
      key: `password-sign-in:email:${email.trim().toLowerCase()}`,
      limit: rateLimit.perEmailLimit,
    },
    ...(isNonEmptyString(clientIp)
      ? [
          {
            key: `password-sign-in:ip:${clientIp}`,
            limit: rateLimit.perIpLimit,
          },
        ]
      : []),
  ];

  const [admittedCount] = await throttlerService.tryConsumeTokenBuckets({
    buckets: buckets.map(({ key, limit }) => ({
      key,
      burst: limit,
      refillPerWindow: limit,
      windowMs: rateLimit.windowMs,
    })),
    tokensToConsume: 1,
    allowPartial: false,
  });

  if (admittedCount !== 1) {
    throw new ThrottlerException(
      'Password sign-in limit reached',
      ThrottlerExceptionCode.LIMIT_REACHED,
    );
  }

  const result = await checkPassword();

  await Promise.all(
    buckets.map(({ key, limit }) =>
      throttlerService.tokenBucketRefund({
        key,
        tokensToRefund: 1,
        maxTokens: limit,
      }),
    ),
  );

  return result;
};
