import { Injectable } from '@nestjs/common';

import { isNonEmptyArray } from 'twenty-shared/utils';

import { buildPasswordSignInRateLimitBuckets } from 'src/engine/core-modules/auth/utils/build-password-sign-in-rate-limit-buckets.util';
import {
  ThrottlerException,
  ThrottlerExceptionCode,
} from 'src/engine/core-modules/throttler/throttler.exception';
import { ThrottlerService } from 'src/engine/core-modules/throttler/throttler.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

type PasswordSignInClient = {
  email: string;
  clientIp: string | undefined;
};

@Injectable()
export class PasswordSignInThrottlerService {
  constructor(
    private readonly throttlerService: ThrottlerService,
    private readonly twentyConfigService: TwentyConfigService,
  ) {}

  async runSignInAttemptOrThrow<TResult>({
    email,
    clientIp,
    attemptSignIn,
  }: PasswordSignInClient & {
    attemptSignIn: () => Promise<TResult>;
  }): Promise<TResult> {
    const { emailBuckets, ipBuckets } = this.buildBuckets({ email, clientIp });
    const buckets = [...emailBuckets, ...ipBuckets];

    if (!isNonEmptyArray(buckets)) {
      return attemptSignIn();
    }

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
    const { emailBuckets } = this.buildBuckets(client);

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

  private buildBuckets({ email, clientIp }: PasswordSignInClient) {
    return buildPasswordSignInRateLimitBuckets({
      email,
      clientIp,
      perEmailAndIpLimit: this.twentyConfigService.get(
        'PASSWORD_SIGN_IN_RATE_LIMITING_PER_EMAIL_AND_IP_LIMIT',
      ),
      perEmailLimit: this.twentyConfigService.get(
        'PASSWORD_SIGN_IN_RATE_LIMITING_PER_EMAIL_LIMIT',
      ),
      perIpLimit: this.twentyConfigService.get(
        'PASSWORD_SIGN_IN_RATE_LIMITING_PER_IP_LIMIT',
      ),
      windowMs: this.twentyConfigService.get(
        'PASSWORD_SIGN_IN_RATE_LIMITING_TTL_IN_MS',
      ),
    });
  }
}
