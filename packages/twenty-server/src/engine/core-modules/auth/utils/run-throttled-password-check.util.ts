import { isNonEmptyString } from '@sniptt/guards';

import { type ThrottlerService } from 'src/engine/core-modules/throttler/throttler.service';

export type PasswordCheckRateLimit = {
  perEmailLimit: number;
  perIpLimit: number;
  windowMs: number;
};

export const runThrottledPasswordCheck = async <TResult>({
  throttlerService,
  email,
  clientIp,
  rateLimit,
  checkPassword,
}: {
  throttlerService: Pick<
    ThrottlerService,
    'tokenBucketThrottleOrThrow' | 'tokenBucketRefund'
  >;
  email: string;
  clientIp: string | undefined;
  rateLimit: PasswordCheckRateLimit;
  checkPassword: () => Promise<TResult>;
}): Promise<TResult> => {
  const buckets = [
    ...(isNonEmptyString(clientIp)
      ? [
          {
            key: `password-sign-in:ip:${clientIp}`,
            maxTokens: rateLimit.perIpLimit,
          },
        ]
      : []),
    {
      key: `password-sign-in:email:${email.trim().toLowerCase()}`,
      maxTokens: rateLimit.perEmailLimit,
    },
  ];

  for (const bucket of buckets) {
    await throttlerService.tokenBucketThrottleOrThrow(
      bucket.key,
      1,
      bucket.maxTokens,
      rateLimit.windowMs,
    );
  }

  const result = await checkPassword();

  await Promise.all(
    buckets.map((bucket) =>
      throttlerService.tokenBucketRefund({
        key: bucket.key,
        tokensToRefund: 1,
        maxTokens: bucket.maxTokens,
      }),
    ),
  );

  return result;
};
