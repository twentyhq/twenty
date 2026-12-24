import { type Request } from 'express';
import { HTTPMethod } from 'twenty-shared/types';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';

import { type AccessTokenService } from 'src/engine/core-modules/auth/token/services/access-token.service';
import { type WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { type LogicFunctionTriggerService } from 'src/engine/core-modules/logic-function/logic-function-trigger/logic-function-trigger.service';
import {
  RouteTriggerException,
  RouteTriggerExceptionCode,
} from 'src/engine/core-modules/logic-function/logic-function-trigger/triggers/route/exceptions/route-trigger.exception';
import { type RouteTriggerIpThrottlerService } from 'src/engine/core-modules/logic-function/logic-function-trigger/triggers/route/route-trigger-ip-throttler.service';
import { RouteTriggerService } from 'src/engine/core-modules/logic-function/logic-function-trigger/triggers/route/route-trigger.service';
import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { type LogicFunctionEntity } from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import { type WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';

const WORKSPACE_ID = '20202020-1c25-4d02-bf25-6aeccf7ea419';
const LOGIC_FUNCTION_ID = '5f4ad4d6-ac34-4f02-8a43-44a5e8b0e7a1';
const CLIENT_IP = '203.0.113.7';
const ROUTE_RATE_LIMIT = { limit: 30, windowSeconds: 60 };

const rateLimitException = new RouteTriggerException(
  'Logic function route rate limit reached',
  RouteTriggerExceptionCode.RATE_LIMIT_EXCEEDED,
);

describe('RouteTriggerService', () => {
  const validateTokenByRequest = jest.fn();
  const run = jest.fn();
  const find = jest.fn();
  const throttleWorkspaceOrThrow = jest.fn();
  const throttlePublicRouteOrThrow = jest.fn();

  const service = new RouteTriggerService(
    { validateTokenByRequest } as unknown as AccessTokenService,
    { run } as unknown as LogicFunctionTriggerService,
    {
      resolveWorkspaceAndPublicDomain: jest.fn().mockResolvedValue({
        workspace: {
          id: WORKSPACE_ID,
          subdomain: 'acme',
          activationStatus: WorkspaceActivationStatus.ACTIVE,
        },
        publicDomain: undefined,
        isPublicDomain: true,
      }),
    } as unknown as WorkspaceDomainsService,
    { get: jest.fn() } as unknown as TwentyConfigService,
    {
      throttleWorkspaceOrThrow,
      throttlePublicRouteOrThrow,
    } as unknown as RouteTriggerIpThrottlerService,
    { find } as unknown as WorkspaceScopedRepository<LogicFunctionEntity>,
  );

  const request = {
    protocol: 'https',
    get: () => 'acme.example.com',
    headers: {},
    path: '/widget/messages',
    ip: CLIENT_IP,
  } as unknown as Request;

  const mockRouteLogicFunction = ({
    isAuthRequired,
  }: {
    isAuthRequired: boolean;
  }) => {
    find.mockResolvedValue([
      {
        id: LOGIC_FUNCTION_ID,
        workspaceId: WORKSPACE_ID,
        httpRouteTriggerSettings: {
          path: '/widget/messages',
          httpMethod: HTTPMethod.POST,
          isAuthRequired,
          rateLimit: ROUTE_RATE_LIMIT,
        },
      },
    ]);
  };

  const handle = () => service.handle({ request, httpMethod: HTTPMethod.POST });

  beforeEach(() => {
    jest.clearAllMocks();
    run.mockResolvedValue({
      kind: 'response',
      response: { status: 200, headers: {}, body: undefined },
    });
    validateTokenByRequest.mockResolvedValue({
      workspace: { id: WORKSPACE_ID },
      application: { id: 'application-id' },
    });
    throttleWorkspaceOrThrow.mockResolvedValue(undefined);
    throttlePublicRouteOrThrow.mockResolvedValue(undefined);
  });

  it('refuses a client over the workspace limit before looking up the routes', async () => {
    throttleWorkspaceOrThrow.mockRejectedValue(rateLimitException);

    await expect(handle()).rejects.toBe(rateLimitException);

    expect(throttleWorkspaceOrThrow).toHaveBeenCalledWith({
      workspaceId: WORKSPACE_ID,
      clientIp: CLIENT_IP,
    });
    expect(find).not.toHaveBeenCalled();
    expect(run).not.toHaveBeenCalled();
  });

  it('refuses a client over the limit of a public route before running the function', async () => {
    mockRouteLogicFunction({ isAuthRequired: false });
    throttlePublicRouteOrThrow.mockRejectedValue(rateLimitException);

    await expect(handle()).rejects.toBe(rateLimitException);

    expect(throttlePublicRouteOrThrow).toHaveBeenCalledWith({
      workspaceId: WORKSPACE_ID,
      logicFunctionId: LOGIC_FUNCTION_ID,
      clientIp: CLIENT_IP,
      rateLimit: ROUTE_RATE_LIMIT,
    });
    expect(run).not.toHaveBeenCalled();
  });

  it('runs a public route for a client within its limits', async () => {
    mockRouteLogicFunction({ isAuthRequired: false });

    await handle();

    expect(throttlePublicRouteOrThrow).toHaveBeenCalledTimes(1);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('does not spend the public route buckets on a route that requires authentication', async () => {
    mockRouteLogicFunction({ isAuthRequired: true });

    await handle();

    expect(throttleWorkspaceOrThrow).toHaveBeenCalledTimes(1);
    expect(throttlePublicRouteOrThrow).not.toHaveBeenCalled();
    expect(run).toHaveBeenCalledTimes(1);
  });
});
