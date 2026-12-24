import { Injectable } from '@nestjs/common';

import { type HttpRouteTriggerRateLimit } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import {
  RouteTriggerException,
  RouteTriggerExceptionCode,
} from 'src/engine/core-modules/logic-function/logic-function-trigger/triggers/route/exceptions/route-trigger.exception';
import { ThrottlerService } from 'src/engine/core-modules/throttler/throttler.service';
import { getClientNetworkFromIp } from 'src/engine/core-modules/throttler/utils/get-client-network-from-ip.util';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

type RouteTriggerIpRateLimitBucket = {
  key: string;
  limit: number;
  windowMs: number;
};

@Injectable()
export class RouteTriggerIpThrottlerService {
  constructor(
    private readonly throttlerService: ThrottlerService,
    private readonly twentyConfigService: TwentyConfigService,
  ) {}

  async throttleWorkspaceOrThrow({
    workspaceId,
    clientIp,
  }: {
    workspaceId: string;
    clientIp: string | undefined;
  }): Promise<void> {
    await this.consumeOrThrow([
      {
        key: `${this.buildKeyPrefix({ workspaceId, clientIp })}:workspace`,
        limit: this.twentyConfigService.get(
          'LOGIC_FUNCTION_ROUTE_IP_RATE_LIMITING_WORKSPACE_LIMIT',
        ),
        windowMs: this.twentyConfigService.get(
          'LOGIC_FUNCTION_ROUTE_IP_RATE_LIMITING_WORKSPACE_TTL_IN_MS',
        ),
      },
    ]);
  }

  async throttlePublicRouteOrThrow({
    workspaceId,
    logicFunctionId,
    clientIp,
    rateLimit,
  }: {
    workspaceId: string;
    logicFunctionId: string;
    clientIp: string | undefined;
    rateLimit: HttpRouteTriggerRateLimit | undefined;
  }): Promise<void> {
    const keyPrefix = `${this.buildKeyPrefix({ workspaceId, clientIp })}:logic-function:${logicFunctionId}`;

    await this.consumeOrThrow([
      // Checked along with the instance buckets, so an app can lower its route's limit but never raise it
      ...(isDefined(rateLimit)
        ? [
            {
              key: `${keyPrefix}:route`,
              limit: rateLimit.limit,
              windowMs: rateLimit.windowSeconds * 1000,
            },
          ]
        : []),
      {
        key: `${keyPrefix}:short`,
        limit: this.twentyConfigService.get(
          'LOGIC_FUNCTION_ROUTE_IP_RATE_LIMITING_SHORT_LIMIT',
        ),
        windowMs: this.twentyConfigService.get(
          'LOGIC_FUNCTION_ROUTE_IP_RATE_LIMITING_SHORT_TTL_IN_MS',
        ),
      },
      {
        key: `${keyPrefix}:long`,
        limit: this.twentyConfigService.get(
          'LOGIC_FUNCTION_ROUTE_IP_RATE_LIMITING_LONG_LIMIT',
        ),
        windowMs: this.twentyConfigService.get(
          'LOGIC_FUNCTION_ROUTE_IP_RATE_LIMITING_LONG_TTL_IN_MS',
        ),
      },
    ]);
  }

  private buildKeyPrefix({
    workspaceId,
    clientIp,
  }: {
    workspaceId: string;
    clientIp: string | undefined;
  }): string {
    return `logic-function-route:{${workspaceId}}:ip:${getClientNetworkFromIp(clientIp ?? 'unknown')}`;
  }

  private async consumeOrThrow(
    buckets: RouteTriggerIpRateLimitBucket[],
  ): Promise<void> {
    const [admittedCount, exhaustedBucketPosition, retryAfterMs] =
      await this.throttlerService.tryConsumeTokenBuckets({
        buckets: buckets.map(({ key, limit, windowMs }) => ({
          key,
          burst: limit,
          refillPerWindow: limit,
          windowMs,
        })),
        tokensToConsume: 1,
        allowPartial: false,
      });

    if (admittedCount === 1) {
      return;
    }

    const exhaustedBucket = buckets[exhaustedBucketPosition - 1] ?? buckets[0];

    throw new RouteTriggerException(
      `Logic function route rate limit reached (${exhaustedBucket.limit} requests per ${exhaustedBucket.windowMs} ms per IP)`,
      RouteTriggerExceptionCode.RATE_LIMIT_EXCEEDED,
      {
        exhaustedRateLimit: {
          limitValue: exhaustedBucket.limit,
          remaining: 0,
          retryAfterMs,
        },
      },
    );
  }
}
