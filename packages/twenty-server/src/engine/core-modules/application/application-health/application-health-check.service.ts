import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import {
  USER_HEALTH_CHECK_RATE_LIMIT_MAX,
  USER_HEALTH_CHECK_RATE_LIMIT_WINDOW_MS,
} from 'src/engine/core-modules/application/application-health/constants/user-health-check-rate-limit.constant';
import {
  fromHealthCheckDataToResultDto,
  UNKNOWN_HEALTH_CHECK_RESULT,
} from 'src/engine/core-modules/application/application-health/utils/from-health-check-data-to-result-dto.util';
import { buildUserHealthCheckRateLimitKey } from 'src/engine/core-modules/application/application-health/utils/build-user-health-check-rate-limit-key.util';
import { getHealthCheckLogicFunctionIdForUser } from 'src/engine/core-modules/application/application-health/utils/get-health-check-logic-function-id-for-user.util';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type ApplicationHealthCheckResultDTO } from 'src/engine/core-modules/application/dtos/application-health-check-result.dto';
import { LogicFunctionExecutorService } from 'src/engine/core-modules/logic-function/logic-function-executor/logic-function-executor.service';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { ThrottlerService } from 'src/engine/core-modules/throttler/throttler.service';
import { LogicFunctionPermissionService } from 'src/engine/core-modules/logic-function/logic-function-permission/logic-function-permission.service';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { PermissionsException } from 'src/engine/permissions/permissions.exception';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { getCallingApplicationFromAuthContext } from 'src/engine/core-modules/application/utils/get-calling-application-from-auth-context.util';

@Injectable()
export class ApplicationHealthCheckService {
  constructor(
    private readonly applicationService: ApplicationService,
    private readonly logicFunctionExecutorService: LogicFunctionExecutorService,
    private readonly throttlerService: ThrottlerService,
    private readonly logicFunctionPermissionService: LogicFunctionPermissionService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  async run({
    applicationId,
    workspaceId,
    authContext,
  }: {
    applicationId: string;
    workspaceId: string;
    authContext: WorkspaceAuthContext;
  }): Promise<ApplicationHealthCheckResultDTO | null> {
    const application =
      await this.applicationService.findOneApplicationWithRelationsOrThrow({
        id: applicationId,
        workspaceId,
      });

    const { healthCheckLogicFunctionId, isUserHealthCheckEnabled } =
      application;

    if (
      !isDefined(isUserHealthCheckEnabled) ||
      isUserHealthCheckEnabled ||
      !isDefined(healthCheckLogicFunctionId)
    ) {
      return null;
    }

    const { flatLogicFunctionMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatLogicFunctionMaps',
      ]);

    await this.logicFunctionPermissionService.assertCanInvokeOrThrow({
      authContext,
      callingApplication: getCallingApplicationFromAuthContext(authContext),
      flatLogicFunction: findFlatEntityByIdInFlatEntityMapsOrThrow({
        flatEntityId: healthCheckLogicFunctionId,
        flatEntityMaps: flatLogicFunctionMaps,
      }),
    });

    // Checked as its caller, but a workspace check runs with no user, as apps expect
    return await this.executeHealthCheck({
      healthCheckLogicFunctionId,
      workspaceId,
      payload: {},
      authContext: buildSystemAuthContext(workspaceId),
    });
  }

  async runForUser({
    applicationId,
    workspaceId,
    userWorkspaceId,
    authContext,
  }: {
    applicationId: string;
    workspaceId: string;
    userWorkspaceId: string;
    authContext: WorkspaceAuthContext;
  }): Promise<ApplicationHealthCheckResultDTO | null> {
    const application = await this.applicationService.findOneApplicationOrThrow(
      {
        id: applicationId,
        workspaceId,
      },
    );
    const healthCheckLogicFunctionId =
      getHealthCheckLogicFunctionIdForUser(application);

    if (!isDefined(healthCheckLogicFunctionId)) {
      return null;
    }

    await this.throttlerService.tokenBucketThrottleOrThrow(
      buildUserHealthCheckRateLimitKey({
        workspaceId,
        userWorkspaceId,
        applicationId: application.id,
      }),
      1,
      USER_HEALTH_CHECK_RATE_LIMIT_MAX,
      USER_HEALTH_CHECK_RATE_LIMIT_WINDOW_MS,
    );

    return await this.executeHealthCheck({
      healthCheckLogicFunctionId,
      workspaceId,
      payload: { userWorkspaceId },
      authContext,
    });
  }

  private async executeHealthCheck({
    healthCheckLogicFunctionId,
    workspaceId,
    payload,
    authContext,
  }: {
    healthCheckLogicFunctionId: string;
    workspaceId: string;
    payload: object;
    authContext: WorkspaceAuthContext;
  }): Promise<ApplicationHealthCheckResultDTO> {
    const executionResult = await this.logicFunctionExecutorService
      .execute({
        logicFunctionId: healthCheckLogicFunctionId,
        workspaceId,
        payload,
        authContext,
      })
      .catch((error: unknown) => {
        if (error instanceof PermissionsException) {
          throw error;
        }

        return null;
      });

    if (!isDefined(executionResult) || isDefined(executionResult.error)) {
      return UNKNOWN_HEALTH_CHECK_RESULT;
    }

    return fromHealthCheckDataToResultDto(executionResult.data);
  }
}
