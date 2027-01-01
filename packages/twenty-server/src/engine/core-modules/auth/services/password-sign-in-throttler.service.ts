import { Injectable } from '@nestjs/common';

import { buildPasswordSignInRateLimitBuckets } from 'src/engine/core-modules/auth/utils/build-password-sign-in-rate-limit-buckets.util';
import {
  ThrottlerException,
  ThrottlerExceptionCode,
} from 'src/engine/core-modules/throttler/throttler.exception';
import { ThrottlerService } from 'src/engine/core-modules/throttler/throttler.service';

type PasswordSignInClient = {
  email: string;
  clientIp: string | undefined;
};

@Injectable()
export class PasswordSignInThrottlerService {
  constructor(private readonly throttlerService: ThrottlerService) {}

  async runSignInAttemptOrThrow<TResult>({
    email,
    clientIp,
    attemptSignIn,
  }: PasswordSignInClient & {
    attemptSignIn: () => Promise<TResult>;
  }): Promise<TResult> {
    const { emailBuckets, ipBuckets } = buildPasswordSignInRateLimitBuckets({
      email,
      clientIp,
    });
    const buckets = [...emailBuckets, ...ipBuckets];

    const [admittedCount] = await this.throttlerService.tryConsumeTokenBuckets({
      buckets,
      tokensToConsume: 1,
      allowPartial: false,
    });

    if (admittedCount !== 1) {
      throw new ThrottlerException(
        'Password sign-in limit reached',
        ThrottlerExceptionCode.LIMIT_REACHED,
      );
    }

    const result = await attemptSignIn();

    await Promise.all(
      buckets.map(({ key, burst }) =>
        this.throttlerService.tokenBucketRefund({
          key,
          tokensToRefund: 1,
          maxTokens: burst,
        }),
      ),
    );

    return result;
  }

  async refillEmailBuckets(client: PasswordSignInClient): Promise<void> {
    const { emailBuckets } = buildPasswordSignInRateLimitBuckets(client);

    await Promise.all(
      emailBuckets.map(({ key, burst }) =>
        this.throttlerService.tokenBucketRefund({
          key,
          tokensToRefund: burst,
          maxTokens: burst,
        }),
      ),
    );
  }
}
