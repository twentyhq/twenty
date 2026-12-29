import { Test } from '@nestjs/testing';

import { ApplicationHealthCheckService } from 'src/engine/core-modules/application/application-health/application-health-check.service';
import { UNKNOWN_HEALTH_CHECK_RESULT } from 'src/engine/core-modules/application/application-health/utils/from-health-check-data-to-result-dto.util';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { LogicFunctionExecutorService } from 'src/engine/core-modules/logic-function/logic-function-executor/logic-function-executor.service';
import { LogicFunctionPermissionService } from 'src/engine/core-modules/logic-function/logic-function-permission/logic-function-permission.service';
import { ThrottlerService } from 'src/engine/core-modules/throttler/throttler.service';
import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const WORKSPACE_ID = 'workspace-id';
const AUTH_CONTEXT = { type: 'user' } as WorkspaceAuthContext;
const HEALTH_CHECK_LOGIC_FUNCTION = {
  id: 'health-check-id',
  universalIdentifier: 'health-check-universal-identifier',
  applicationId: 'application-id',
};

const NOT_AUTHORIZED = new PermissionsException(
  'Application not authorized',
  PermissionsExceptionCode.APPLICATION_NOT_AUTHORIZED,
);

const buildService = async (
  execute: jest.Mock,
  assertCanInvokeOrThrow: jest.Mock = jest.fn(),
) => {
  const testingModule = await Test.createTestingModule({
    providers: [
      ApplicationHealthCheckService,
      {
        provide: ApplicationService,
        useValue: {
          findOneApplicationWithRelationsOrThrow: async () => ({
            healthCheckLogicFunctionId: 'health-check-id',
            isUserHealthCheckEnabled: false,
          }),
        },
      },
      { provide: LogicFunctionExecutorService, useValue: { execute } },
      { provide: ThrottlerService, useValue: {} },
      {
        provide: LogicFunctionPermissionService,
        useValue: { assertCanInvokeOrThrow },
      },
      {
        provide: WorkspaceCacheService,
        useValue: {
          getOrRecompute: async () => ({
            flatLogicFunctionMaps: {
              byUniversalIdentifier: {
                [HEALTH_CHECK_LOGIC_FUNCTION.universalIdentifier]:
                  HEALTH_CHECK_LOGIC_FUNCTION,
              },
              universalIdentifierById: {
                [HEALTH_CHECK_LOGIC_FUNCTION.id]:
                  HEALTH_CHECK_LOGIC_FUNCTION.universalIdentifier,
              },
            },
          }),
        },
      },
    ],
  }).compile();

  return testingModule.get(ApplicationHealthCheckService);
};

const run = (service: ApplicationHealthCheckService) =>
  service.run({
    applicationId: 'application-id',
    workspaceId: WORKSPACE_ID,
    authContext: AUTH_CONTEXT,
  });

describe('ApplicationHealthCheckService', () => {
  it('checks its caller, then runs the workspace check with no user', async () => {
    const execute = jest.fn().mockResolvedValue({ data: null });
    const assertCanInvokeOrThrow = jest.fn();

    await run(await buildService(execute, assertCanInvokeOrThrow));

    expect(assertCanInvokeOrThrow).toHaveBeenCalledWith({
      authContext: AUTH_CONTEXT,
      flatLogicFunction: HEALTH_CHECK_LOGIC_FUNCTION,
    });
    expect(execute).toHaveBeenCalledWith(
      expect.objectContaining({
        authContext: expect.objectContaining({ type: 'system' }),
      }),
    );
  });

  it('refuses a caller who may not use the application', async () => {
    const execute = jest.fn();
    const service = await buildService(
      execute,
      jest.fn().mockRejectedValue(NOT_AUTHORIZED),
    );

    await expect(run(service)).rejects.toBe(NOT_AUTHORIZED);
    expect(execute).not.toHaveBeenCalled();
  });

  it('passes on a refusal from the run instead of reporting it as unknown', async () => {
    const service = await buildService(
      jest.fn().mockRejectedValue(NOT_AUTHORIZED),
    );

    await expect(run(service)).rejects.toBe(NOT_AUTHORIZED);
  });

  it('reports an unknown result when the health check itself fails', async () => {
    const service = await buildService(
      jest.fn().mockRejectedValue(new Error('timeout')),
    );

    await expect(run(service)).resolves.toEqual(UNKNOWN_HEALTH_CHECK_RESULT);
  });
});
