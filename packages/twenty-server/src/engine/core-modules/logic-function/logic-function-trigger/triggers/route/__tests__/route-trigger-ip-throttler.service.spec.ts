import {
  RouteTriggerException,
  RouteTriggerExceptionCode,
} from 'src/engine/core-modules/logic-function/logic-function-trigger/triggers/route/exceptions/route-trigger.exception';
import { RouteTriggerIpThrottlerService } from 'src/engine/core-modules/logic-function/logic-function-trigger/triggers/route/route-trigger-ip-throttler.service';
import { type ThrottlerService } from 'src/engine/core-modules/throttler/throttler.service';
import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

const CONFIG_VARIABLES: Record<string, number> = {
  LOGIC_FUNCTION_ROUTE_IP_RATE_LIMITING_SHORT_LIMIT: 10,
  LOGIC_FUNCTION_ROUTE_IP_RATE_LIMITING_SHORT_TTL_IN_MS: 1000,
  LOGIC_FUNCTION_ROUTE_IP_RATE_LIMITING_LONG_LIMIT: 120,
  LOGIC_FUNCTION_ROUTE_IP_RATE_LIMITING_LONG_TTL_IN_MS: 60_000,
  LOGIC_FUNCTION_ROUTE_IP_RATE_LIMITING_WORKSPACE_LIMIT: 600,
  LOGIC_FUNCTION_ROUTE_IP_RATE_LIMITING_WORKSPACE_TTL_IN_MS: 60_000,
};

const WORKSPACE_ID = '20202020-1c25-4d02-bf25-6aeccf7ea419';
const LOGIC_FUNCTION_ID = '5f4ad4d6-ac34-4f02-8a43-44a5e8b0e7a1';

describe('RouteTriggerIpThrottlerService', () => {
  const tryConsumeTokenBuckets = jest.fn();

  const service = new RouteTriggerIpThrottlerService(
    { tryConsumeTokenBuckets } as unknown as ThrottlerService,
    {
      get: (key: string) => CONFIG_VARIABLES[key],
    } as unknown as TwentyConfigService,
  );

  const catchRouteTriggerException = async (
    promise: Promise<void>,
  ): Promise<RouteTriggerException> => {
    const error = await promise.catch((caughtError) => caughtError);

    expect(error).toBeInstanceOf(RouteTriggerException);

    return error;
  };

  beforeEach(() => {
    tryConsumeTokenBuckets.mockReset();
    tryConsumeTokenBuckets.mockResolvedValue([1, 0, 0]);
  });

  it('spends one bucket per client IP and workspace before the route lookup', async () => {
    await service.throttleWorkspaceOrThrow({
      workspaceId: WORKSPACE_ID,
      clientIp: '203.0.113.7',
    });

    expect(tryConsumeTokenBuckets).toHaveBeenCalledWith({
      buckets: [
        {
          key: `logic-function-route:{${WORKSPACE_ID}}:ip:203.0.113.7:workspace`,
          burst: 600,
          refillPerWindow: 600,
          windowMs: 60_000,
        },
      ],
      tokensToConsume: 1,
      allowPartial: false,
    });
  });

  it('spends the short and long buckets of a public route in one call', async () => {
    await service.throttlePublicRouteOrThrow({
      workspaceId: WORKSPACE_ID,
      logicFunctionId: LOGIC_FUNCTION_ID,
      clientIp: '203.0.113.7',
      rateLimit: undefined,
    });

    const keyPrefix = `logic-function-route:{${WORKSPACE_ID}}:ip:203.0.113.7:logic-function:${LOGIC_FUNCTION_ID}`;

    expect(tryConsumeTokenBuckets).toHaveBeenCalledTimes(1);
    expect(tryConsumeTokenBuckets).toHaveBeenCalledWith({
      buckets: [
        {
          key: `${keyPrefix}:short`,
          burst: 10,
          refillPerWindow: 10,
          windowMs: 1000,
        },
        {
          key: `${keyPrefix}:long`,
          burst: 120,
          refillPerWindow: 120,
          windowMs: 60_000,
        },
      ],
      tokensToConsume: 1,
      allowPartial: false,
    });
  });

  it('adds the route rate limit to the instance buckets instead of replacing them', async () => {
    await service.throttlePublicRouteOrThrow({
      workspaceId: WORKSPACE_ID,
      logicFunctionId: LOGIC_FUNCTION_ID,
      clientIp: '203.0.113.7',
      rateLimit: { limit: 100_000, windowSeconds: 30 },
    });

    const [{ buckets }] = tryConsumeTokenBuckets.mock.calls[0];

    expect(buckets).toHaveLength(3);
    expect(buckets[0]).toEqual({
      key: `logic-function-route:{${WORKSPACE_ID}}:ip:203.0.113.7:logic-function:${LOGIC_FUNCTION_ID}:route`,
      burst: 100_000,
      refillPerWindow: 100_000,
      windowMs: 30_000,
    });
    expect(buckets[1].burst).toBe(10);
    expect(buckets[2].burst).toBe(120);
  });

  it('counts the addresses of one IPv6 /64 as one client', async () => {
    await service.throttleWorkspaceOrThrow({
      workspaceId: WORKSPACE_ID,
      clientIp: '2001:db8:1:2:aaaa:bbbb:cccc:dddd',
    });
    await service.throttleWorkspaceOrThrow({
      workspaceId: WORKSPACE_ID,
      clientIp: '2001:db8:1:2::1',
    });

    const [firstKey, secondKey] = tryConsumeTokenBuckets.mock.calls.map(
      ([{ buckets }]) => buckets[0].key,
    );

    expect(firstKey).toBe(secondKey);
  });

  it('refuses with the exhausted bucket limit and the retry delay', async () => {
    tryConsumeTokenBuckets.mockResolvedValue([0, 2, 4200]);

    const error = await catchRouteTriggerException(
      service.throttlePublicRouteOrThrow({
        workspaceId: WORKSPACE_ID,
        logicFunctionId: LOGIC_FUNCTION_ID,
        clientIp: '203.0.113.7',
        rateLimit: undefined,
      }),
    );

    expect(error.code).toBe(RouteTriggerExceptionCode.RATE_LIMIT_EXCEEDED);
    expect(error.exhaustedRateLimit).toEqual({
      limitValue: 120,
      remaining: 0,
      retryAfterMs: 4200,
    });
  });

  it('refuses a request without a client IP from a bucket shared by all such requests', async () => {
    tryConsumeTokenBuckets.mockResolvedValue([0, 1, 100]);

    const error = await catchRouteTriggerException(
      service.throttleWorkspaceOrThrow({
        workspaceId: WORKSPACE_ID,
        clientIp: undefined,
      }),
    );

    expect(tryConsumeTokenBuckets.mock.calls[0][0].buckets[0].key).toBe(
      `logic-function-route:{${WORKSPACE_ID}}:ip:unknown:workspace`,
    );
    expect(error.exhaustedRateLimit?.limitValue).toBe(600);
  });
});
