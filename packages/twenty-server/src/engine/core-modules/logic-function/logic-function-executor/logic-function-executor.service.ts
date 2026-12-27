import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import {
  DEFAULT_API_KEY_NAME,
  DEFAULT_API_URL_NAME,
  DEFAULT_APP_ACCESS_TOKEN_NAME,
  DEFAULT_APP_APPLICATION_ACCESS_TOKEN_NAME,
  DEFAULT_FUNCTIONS_URL_NAME,
  DEFAULT_INTERNAL_API_URL_NAME,
  DEFAULT_SERVER_ROUTES_URL_NAME,
} from 'twenty-shared/application-runtime';
import {
  type LogicFunctionExecutionContext,
  type LogicFunctionRetryContext,
} from 'twenty-shared/logic-function';
import { isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';
import { v4 } from 'uuid';

import {
  type LogicFunctionExecuteResult,
  type LogicFunctionTranspileParams,
  type LogicFunctionTranspileResult,
  type LogicFunctionEnsureExecutorUpToDateParams,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/interfaces/logic-function-driver.interface';

import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { isBillingExemptApplication } from 'src/engine/core-modules/application/application-marketplace/utils/is-billing-exempt-application.util';
import { ApplicationRegistrationVariableService } from 'src/engine/core-modules/application/application-registration-variable/application-registration-variable.service';
import { ApplicationStopService } from 'src/engine/core-modules/application/application-stop/application-stop.service';
import { UserApplicationVariableValueService } from 'src/engine/core-modules/application/application-variable/user-application-variable-value.service';
import { ApplicationVariableEntityService } from 'src/engine/core-modules/application/application-variable/application-variable.service';
import { type FlatApplicationVariableMaps } from 'src/engine/metadata-modules/flat-application-variable/types/flat-application-variable-maps.type';
import { FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { ApplicationTokenService } from 'src/engine/core-modules/auth/token/services/application-token.service';
import { WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { EventLogEmitterService } from 'src/engine/core-modules/event-logs/emit/event-log-emitter.service';
import { LOGIC_FUNCTION_EXECUTED_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/logic-function/logic-function-executed';
import { EventLogLiveService } from 'src/engine/core-modules/event-logs/live/event-log-live.service';
import { parseApplicationLogLines } from 'src/engine/core-modules/event-logs/producers/application-log/parse-application-log-lines';
import { FileStorageDriverFactory } from 'src/engine/core-modules/file-storage/file-storage-driver.factory';
import { LogicFunctionDriverFactory } from 'src/engine/core-modules/logic-function/logic-function-drivers/logic-function-driver.factory';
import { type ExecutableFlatLogicFunction } from 'src/engine/core-modules/logic-function/logic-function-drivers/types/executable-flat-logic-function.type';
import { LogicFunctionExecutionThrottleService } from 'src/engine/core-modules/logic-function/logic-function-execution-throttle/logic-function-execution-throttle.service';
import { ALLOWED_OUTBOUND_HOSTS_ENV_VARIABLE_NAME } from 'src/engine/core-modules/logic-function/logic-function-executor/constants/allowed-outbound-hosts-env-variable-name.constant';
import { ENGINE_INJECTED_SECRET_ENV_VARIABLE_NAMES } from 'src/engine/core-modules/logic-function/logic-function-executor/constants/engine-injected-secret-env-variable-names.constant';
import { buildAllowedOutboundHosts } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/build-allowed-outbound-hosts.util';
import { buildLogicFunctionErrorLogLine } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/build-logic-function-error-log-line.util';
import { buildLogicFunctionExecutionUsage } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/build-logic-function-execution-usage.util';
import { buildLogicFunctionRunMetricEvent } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/build-logic-function-run-metric-event.util';
import { buildWorkflowCodeStepFlatLogicFunction } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/build-workflow-code-step-flat-logic-function.util';
import { isLogicFunctionRetryScheduled } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/is-logic-function-retry-scheduled.util';
import { redactLogicFunctionExecuteResult } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/redact-logic-function-execute-result.util';
import { redactError } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/redact-error.util';
import { removeOAuthClientSecretVariables } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/remove-oauth-client-secret-variables.util';
import { type AccessLimit } from 'src/engine/core-modules/auth/types/access-limit.schema';
import { SERVER_ROUTE_PATH } from 'src/engine/core-modules/server-route-trigger/constants/server-route-path.constant';
import {
  ThrottlerExceptionCode,
  getThrottlerExceptionUserFriendlyMessage,
} from 'src/engine/core-modules/throttler/throttler.exception';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { UsageLimitQuotaService } from 'src/engine/core-modules/usage-limit/services/usage-limit-quota.service';
import { UsageQuotaAdmissionService } from 'src/engine/core-modules/usage-limit/services/usage-quota-admission.service';
import { UsageOperationType } from 'src/engine/core-modules/usage/enums/usage-operation-type.enum';
import { UsageResourceType } from 'src/engine/core-modules/usage/enums/usage-resource-type.enum';
import { type UsageSpenders } from 'src/engine/core-modules/usage/types/usage-spenders.type';
import { resolveWorkspaceMemberIdForUser } from 'src/engine/core-modules/user/utils/resolve-workspace-member-id-for-user.util';
import { isWorkspaceSuspended } from 'src/engine/core-modules/workspace/utils/is-workspace-suspended.util';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import {
  LogicFunctionException,
  LogicFunctionExceptionCode,
} from 'src/engine/metadata-modules/logic-function/logic-function.exception';
import { FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';
import { SubscriptionChannel } from 'src/engine/subscriptions/enums/subscription-channel.enum';
import { SubscriptionService } from 'src/engine/subscriptions/subscription.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { getCallingApplicationFromAuthContext } from 'src/engine/core-modules/application/utils/get-calling-application-from-auth-context.util';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { getLogicFunctionTokenLimits } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/get-logic-function-token-limits.util';
import { getUserFromAuthContext } from 'src/engine/core-modules/auth/utils/get-user-from-auth-context.util';
import { LogicFunctionPermissionService } from 'src/engine/core-modules/logic-function/logic-function-permission/logic-function-permission.service';
import { cleanServerUrl } from 'src/utils/clean-server-url';
import { CustomException } from 'src/utils/custom-exception';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import {
  WARM_UP_LOGIC_FUNCTION_JOB_NAME,
  WARM_UP_LOGIC_FUNCTION_JOB_OPTIONS,
  type WarmUpLogicFunctionJobData,
} from 'src/engine/core-modules/logic-function/logic-function-warm-up/jobs/warm-up-logic-function.job-constants';
import { LogicFunctionExecutionMode } from 'src/engine/metadata-modules/logic-function/logic-function.entity';

export class LogicFunctionExecutionException extends CustomException<LogicFunctionExecutionExceptionCode> {
  constructor(
    message: string,
    public readonly code: LogicFunctionExecutionExceptionCode,
    {
      userFriendlyMessage,
      statusCode,
    }: { userFriendlyMessage?: MessageDescriptor; statusCode?: number } = {},
  ) {
    super(message, code, {
      userFriendlyMessage:
        userFriendlyMessage ??
        (code === LogicFunctionExecutionExceptionCode.LOGIC_FUNCTION_NOT_FOUND
          ? msg`Logic function not found.`
          : msg`An error occurred.`),
      statusCode,
    });
    this.name = 'LogicFunctionExecutionException';
  }
}

export enum LogicFunctionExecutionExceptionCode {
  LOGIC_FUNCTION_NOT_FOUND = 'LOGIC_FUNCTION_NOT_FOUND',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
}

type ExecutionArgs = {
  workspaceId: string;
  flatApplication: FlatApplication;
  flatLogicFunction: ExecutableFlatLogicFunction;
  flatApplicationVariableMaps: FlatApplicationVariableMaps;
  spenders: UsageSpenders;
  payload: object;
  userId?: string;
  userWorkspaceId?: string;
  limits?: AccessLimit[];
  workspaceDeletionRequestTimestamp?: string;
  retry?: LogicFunctionRetryContext;
  withheldServerVariableNames?: string[];
};

type ExecutionAdmissionOptions = {
  shouldEnforceUsageLimits?: boolean;
  // Cleanup hooks opt out so uninstall and disconnect still run while a workspace is suspended or deleted.
  shouldRefuseSuspendedWorkspace?: boolean;
};

type LogicFunctionExecutionRequest = {
  logicFunctionId: string;
  workspaceId: string;
  payload: object;
  workspaceDeletionRequestTimestamp?: string;
  retry?: LogicFunctionRetryContext;
  handlerName?: string;
  withheldServerVariableNames?: string[];
} & ExecutionAdmissionOptions;

@Injectable()
export class LogicFunctionExecutorService {
  private readonly logger = new Logger(LogicFunctionExecutorService.name);

  constructor(
    private readonly logicFunctionDriverFactory: LogicFunctionDriverFactory,
    private readonly logicFunctionExecutionThrottleService: LogicFunctionExecutionThrottleService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly applicationTokenService: ApplicationTokenService,
    private readonly applicationRegistrationVariableService: ApplicationRegistrationVariableService,
    private readonly applicationVariableService: ApplicationVariableEntityService,
    private readonly userApplicationVariableValueService: UserApplicationVariableValueService,
    private readonly subscriptionService: SubscriptionService,
    private readonly eventLogLiveService: EventLogLiveService,
    private readonly eventLogEmitterService: EventLogEmitterService,
    private readonly usageQuotaAdmissionService: UsageQuotaAdmissionService,
    private readonly usageLimitQuotaService: UsageLimitQuotaService,
    private readonly workspaceDomainsService: WorkspaceDomainsService,
    private readonly applicationStopService: ApplicationStopService,
    private readonly coreEntityCacheService: CoreEntityCacheService,
    private readonly fileStorageDriverFactory: FileStorageDriverFactory,
    private readonly logicFunctionPermissionService: LogicFunctionPermissionService,
    private readonly applicationAccessService: ApplicationAccessService,
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    @InjectMessageQueue(MessageQueue.lambdaManagementQueue)
    private readonly lambdaManagementQueueService: MessageQueueService,
  ) {}

  async executeOrThrow({
    toException,
    ...executeArgs
  }: Parameters<LogicFunctionExecutorService['execute']>[0] & {
    toException: (failure: {
      reason: string;
      thrownMessage?: string;
    }) => CustomException;
  }): Promise<LogicFunctionExecuteResult['data']> {
    const executionResult = await this.execute(executeArgs).catch(
      (error: unknown) => {
        if (error instanceof CustomException) {
          throw error;
        }

        throw toException({
          reason: `could not be executed: ${error instanceof Error ? error.message : String(error)}`,
        });
      },
    );

    if (isDefined(executionResult.error)) {
      const { errorMessage } = executionResult.error;

      throw toException({
        reason: `failed: ${errorMessage}`,
        thrownMessage: errorMessage,
      });
    }

    return executionResult.data;
  }

  async execute({
    logicFunctionId,
    workspaceId,
    authContext,
    ...executionArgs
  }: LogicFunctionExecutionRequest & {
    authContext: WorkspaceAuthContext;
  }): Promise<LogicFunctionExecuteResult> {
    const flatEntities = await this.getFlatEntitiesOrThrow({
      workspaceId,
      logicFunctionId,
    });

    await this.logicFunctionPermissionService.assertCanInvokeOrThrow({
      authContext,
      callingApplication: getCallingApplicationFromAuthContext(authContext),
      flatLogicFunction: flatEntities.flatLogicFunction,
    });

    return this.executeFlatLogicFunction({
      ...executionArgs,
      ...flatEntities,
      ...getUserFromAuthContext(authContext),
      limits: getLogicFunctionTokenLimits(authContext),
      workspaceId,
    });
  }

  // Unchecked: an admin set up the automation, and the user whose action queued it only bounds its data access
  async executeQueuedJob({
    logicFunctionId,
    workspaceId,
    ...executionArgs
  }: LogicFunctionExecutionRequest &
    Pick<
      ExecutionArgs,
      'userId' | 'userWorkspaceId' | 'limits'
    >): Promise<LogicFunctionExecuteResult> {
    return this.executeFlatLogicFunction({
      ...executionArgs,
      ...(await this.getFlatEntitiesOrThrow({ workspaceId, logicFunctionId })),
      workspaceId,
    });
  }

  private async executeFlatLogicFunction({
    flatLogicFunction,
    flatApplication,
    handlerName,
    ...executionArgs
  }: Omit<LogicFunctionExecutionRequest, 'logicFunctionId'> &
    Omit<ExecutionArgs, 'spenders'>): Promise<LogicFunctionExecuteResult> {
    return this.executeResolved({
      ...executionArgs,
      flatApplication,
      flatLogicFunction: isDefined(handlerName)
        ? { ...flatLogicFunction, handlerName }
        : flatLogicFunction,
      spenders: {
        logicFunctionId: flatLogicFunction.id,
        applicationId: flatApplication.id,
      },
    });
  }

  // Executor update failures reach the warm-up job so it retries them, throttled installs included.
  async warmUp({
    workspaceId,
    logicFunctionId,
  }: {
    workspaceId: string;
    logicFunctionId: string;
  }): Promise<void> {
    const warmUpParams = await this.getWarmUpParams({
      workspaceId,
      logicFunctionId,
    });

    if (!isDefined(warmUpParams)) {
      return;
    }

    const {
      flatLogicFunction,
      flatApplication,
      env,
      secretValues,
      proxiedOutboundHosts,
    } = warmUpParams;
    const driver = this.logicFunctionDriverFactory.getCurrentDriver();

    await driver.ensureExecutorUpToDate({
      flatLogicFunction,
      flatApplication,
      isEgressProxyEnabled: isDefined(proxiedOutboundHosts),
    });

    // Checked right before the invoke: ensuring the executor can take minutes.
    if (
      await this.applicationStopService.isApplicationStopped(
        flatApplication.universalIdentifier,
      )
    ) {
      return;
    }

    await driver.warmUp({
      flatLogicFunction,
      env,
      secretValues,
      proxiedOutboundHosts,
    });
  }

  private async enqueuePrebuiltBundleInstall({
    flatLogicFunction,
    flatApplication,
  }: Pick<
    ExecutionArgs,
    'flatLogicFunction' | 'flatApplication'
  >): Promise<void> {
    const { id, universalIdentifier, checksum, workspaceId } =
      flatLogicFunction;

    try {
      await this.lambdaManagementQueueService.add<WarmUpLogicFunctionJobData>(
        WARM_UP_LOGIC_FUNCTION_JOB_NAME,
        {
          workspaceId,
          applicationId: flatApplication.id,
          logicFunctionUniversalIdentifier: universalIdentifier,
        },
        {
          ...WARM_UP_LOGIC_FUNCTION_JOB_OPTIONS,
          deduplication: { id: `prebuilt-bundle-install:${id}:${checksum}` },
          workspaceId,
          applicationUniversalIdentifier: flatApplication.universalIdentifier,
        },
      );
    } catch (error) {
      this.logger.error(
        `Failed to enqueue the prebuilt bundle install of function ${id} in workspace ${workspaceId}: ${error instanceof Error ? error.message : String(error)}`,
        error instanceof Error ? error.stack : undefined,
      );
    }
  }

  private async getWarmUpParams({
    workspaceId,
    logicFunctionId,
  }: {
    workspaceId: string;
    logicFunctionId: string;
  }): Promise<
    | (LogicFunctionEnsureExecutorUpToDateParams & {
        env: Record<string, string>;
        secretValues: string[];
        proxiedOutboundHosts: string[] | undefined;
      })
    | null
  > {
    try {
      const {
        flatApplication,
        flatLogicFunction,
        flatApplicationVariableMaps,
      } = await this.getFlatEntitiesOrThrow({ workspaceId, logicFunctionId });

      // The bundle's module scope may read process.env, and real executions reuse the warmed module.
      const { envVariables, secretValues, allowedOutboundHosts } =
        await this.getExecutionEnvVariables({
          workspaceId,
          flatApplication,
          flatApplicationVariableMaps,
        });

      return {
        flatLogicFunction,
        flatApplication,
        env: envVariables,
        secretValues,
        proxiedOutboundHosts: allowedOutboundHosts ?? undefined,
      };
    } catch (error) {
      this.logger.warn(
        `Skipping warm-up of logic function ${logicFunctionId} in workspace ${workspaceId}: ` +
          `${error instanceof Error ? error.message : String(error)}`,
      );

      return null;
    }
  }

  // The build runs after admission so a rejected run never spends a compilation
  async executeBuiltCode({
    workspaceId,
    flatApplication,
    getBuiltHandlerPath,
    payload,
    authContext,
    workflowId,
  }: {
    workspaceId: string;
    flatApplication: FlatApplication;
    getBuiltHandlerPath: () => Promise<string>;
    payload: object;
    authContext: WorkspaceAuthContext;
    workflowId?: string;
  }): Promise<LogicFunctionExecuteResult> {
    const spenders: UsageSpenders = {
      logicFunctionId: null,
      applicationId: flatApplication.id,
      workflowId,
    };

    // Inline code requires no permission flag, only its application
    await this.applicationAccessService.assertApplicationsAreReachableOrThrow({
      authContext,
      callingApplication: getCallingApplicationFromAuthContext(authContext),
      operation: 'trigger',
      applicationIds: [flatApplication.id],
    });

    await this.admitExecution({ workspaceId, flatApplication, spenders });

    const builtHandlerPath = await getBuiltHandlerPath();

    const { flatApplicationVariableMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationVariableMaps',
      ]);

    return this.executeAdmitted({
      workspaceId,
      payload,
      ...getUserFromAuthContext(authContext),
      limits: getLogicFunctionTokenLimits(authContext),
      flatApplication,
      flatLogicFunction: buildWorkflowCodeStepFlatLogicFunction({
        flatApplication,
        builtHandlerPath,
      }),
      flatApplicationVariableMaps,
      spenders,
    });
  }

  private async executeResolved({
    shouldEnforceUsageLimits,
    shouldRefuseSuspendedWorkspace,
    ...executionArgs
  }: ExecutionArgs &
    ExecutionAdmissionOptions): Promise<LogicFunctionExecuteResult> {
    await this.admitExecution({
      workspaceId: executionArgs.workspaceId,
      flatApplication: executionArgs.flatApplication,
      spenders: executionArgs.spenders,
      shouldEnforceUsageLimits,
      shouldRefuseSuspendedWorkspace,
    });

    return this.executeAdmitted(executionArgs);
  }

  private async admitExecution({
    workspaceId,
    flatApplication,
    spenders,
    shouldEnforceUsageLimits = true,
    shouldRefuseSuspendedWorkspace = true,
  }: Pick<ExecutionArgs, 'workspaceId' | 'flatApplication' | 'spenders'> &
    ExecutionAdmissionOptions): Promise<void> {
    // Before the shared workspace throttle so a stopped app's flood cannot drain other apps' token bucket.
    await this.assertApplicationNotStopped(flatApplication);

    if (shouldRefuseSuspendedWorkspace) {
      await this.assertWorkspaceNotSuspendedOrThrow(workspaceId);
    }

    await this.throttleExecution(workspaceId);

    if (shouldEnforceUsageLimits) {
      await this.assertExecutionAllowed({
        workspaceId,
        flatApplication,
        spenders,
      });
    }
  }

  private async executeAdmitted({
    workspaceId,
    flatApplication,
    flatLogicFunction,
    flatApplicationVariableMaps,
    spenders,
    payload,
    userId,
    userWorkspaceId,
    limits,
    workspaceDeletionRequestTimestamp,
    retry = { retryCount: 0, maxRetries: 0 },
    withheldServerVariableNames,
  }: ExecutionArgs): Promise<LogicFunctionExecuteResult> {
    const { envVariables, secretValues, allowedOutboundHosts } =
      await this.getExecutionEnvVariables({
        workspaceId,
        flatApplication,
        flatApplicationVariableMaps,
        userId,
        userWorkspaceId,
        limits,
        workspaceDeletionRequestTimestamp,
        withheldServerVariableNames,
      });

    // A warm container can still hold another member's value from an earlier invocation.
    const getRedactionSecretValues = async (): Promise<string[] | null> => {
      try {
        return [
          ...secretValues,
          ...(await this.userApplicationVariableValueService.findSecretValuesOfAllMembers(
            {
              workspaceId,
              applicationId: flatApplication.id,
              flatApplicationVariableMaps,
            },
          )),
        ];
      } catch (error) {
        // Withholds the run's output rather than show it partly redacted.
        this.logger.warn(
          `Could not read member secret values to redact function ${flatLogicFunction.id} in workspace ${workspaceId}: ${error instanceof Error ? error.name : 'unknown error'}`,
        );

        return null;
      }
    };

    const context = await this.buildExecutionContext({
      workspaceId,
      retry,
      userId,
      userWorkspaceId,
    });

    const driver = this.logicFunctionDriverFactory.getCurrentDriver();

    let resultLogicFunction: LogicFunctionExecuteResult;

    try {
      const isPrebuiltBundlePending = await driver.isPrebuiltBundlePending({
        flatLogicFunction,
        flatApplication,
        isEgressProxyEnabled: isDefined(allowedOutboundHosts),
      });

      if (isPrebuiltBundlePending) {
        await this.enqueuePrebuiltBundleInstall({
          flatLogicFunction,
          flatApplication,
        });
      }

      resultLogicFunction = await driver.execute({
        flatLogicFunction: isPrebuiltBundlePending
          ? {
              ...flatLogicFunction,
              executionMode: LogicFunctionExecutionMode.LIVE,
            }
          : flatLogicFunction,
        flatApplication,
        payload,
        context,
        env: envVariables,
        timeoutMs: flatLogicFunction.timeoutSeconds * 1_000,
        proxiedOutboundHosts: allowedOutboundHosts ?? undefined,
      });
    } catch (error) {
      const redactionSecretValues = await getRedactionSecretValues();
      const redactedError = redactError({
        error,
        secretValues: redactionSecretValues,
      });

      this.logger.error(
        `Logic function execution failed: ` +
          `functionId=${flatLogicFunction.id}, ` +
          `workspaceId=${workspaceId}, ` +
          `driver=${driver.constructor.name}, ` +
          `mode=${flatLogicFunction.executionMode}: ${redactedError.message}`,
        redactedError.stack,
      );
      throw redactedError;
    }

    if (
      isNonEmptyString(resultLogicFunction.logs) ||
      isDefined(resultLogicFunction.error)
    ) {
      resultLogicFunction = redactLogicFunctionExecuteResult({
        result: resultLogicFunction,
        secretValues: await getRedactionSecretValues(),
      });
    }

    await this.handleExecutionResult({
      result: resultLogicFunction,
      retry,
      flatApplication,
      flatLogicFunction,
      workspaceId,
      spenders,
    });

    return resultLogicFunction;
  }

  async transpile(
    params: LogicFunctionTranspileParams,
  ): Promise<LogicFunctionTranspileResult> {
    const driver = this.logicFunctionDriverFactory.getCurrentDriver();

    return driver.transpile(params);
  }

  private async assertApplicationNotStopped(
    flatApplication: FlatApplication,
  ): Promise<void> {
    if (
      await this.applicationStopService.isApplicationStopped(
        flatApplication.universalIdentifier,
      )
    ) {
      throw new LogicFunctionException(
        `Application ${flatApplication.universalIdentifier} is temporarily stopped`,
        LogicFunctionExceptionCode.LOGIC_FUNCTION_DISABLED,
      );
    }
  }

  private async assertWorkspaceNotSuspendedOrThrow(
    workspaceId: string,
  ): Promise<void> {
    const workspace = await this.coreEntityCacheService.get(
      'workspaceEntity',
      workspaceId,
    );

    // The cache skips soft-deleted workspaces, so a missing entry means a deleted one.
    if (!isDefined(workspace) || isWorkspaceSuspended(workspace)) {
      throw new LogicFunctionException(
        `Workspace ${workspaceId} is suspended or deleted`,
        LogicFunctionExceptionCode.LOGIC_FUNCTION_WORKSPACE_SUSPENDED,
      );
    }
  }

  private async assertExecutionAllowed({
    workspaceId,
    flatApplication,
    spenders,
  }: {
    workspaceId: string;
    flatApplication: FlatApplication;
    spenders: UsageSpenders;
  }): Promise<void> {
    if (isBillingExemptApplication(flatApplication.universalIdentifier)) {
      return;
    }

    await this.usageQuotaAdmissionService.assertUsageAllowed({
      workspaceId,
      resourceType: UsageResourceType.LOGIC_FUNCTION,
      operationType: UsageOperationType.CODE_EXECUTION,
      spenders,
    });
  }

  private async throttleExecution(workspaceId: string) {
    const hasExecutionToken =
      await this.logicFunctionExecutionThrottleService.consumeToken(
        workspaceId,
      );

    if (!hasExecutionToken) {
      throw new LogicFunctionExecutionException(
        'Logic function execution rate limit exceeded',
        LogicFunctionExecutionExceptionCode.RATE_LIMIT_EXCEEDED,
        {
          userFriendlyMessage: getThrottlerExceptionUserFriendlyMessage(
            ThrottlerExceptionCode.LIMIT_REACHED,
          ),
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
        },
      );
    }
  }

  private async getFlatEntitiesOrThrow({
    workspaceId,
    logicFunctionId,
  }: {
    workspaceId: string;
    logicFunctionId: string;
  }) {
    const {
      flatLogicFunctionMaps,
      flatApplicationMaps,
      flatApplicationVariableMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatLogicFunctionMaps',
      'flatApplicationMaps',
      'flatApplicationVariableMaps',
    ]);

    const flatLogicFunction = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: logicFunctionId,
      flatEntityMaps: flatLogicFunctionMaps,
    });

    if (
      !isDefined(flatLogicFunction) ||
      isDefined(flatLogicFunction.deletedAt)
    ) {
      throw new LogicFunctionExecutionException(
        `Logic function with id ${logicFunctionId} not found`,
        LogicFunctionExecutionExceptionCode.LOGIC_FUNCTION_NOT_FOUND,
      );
    }

    const flatApplication = isDefined(flatLogicFunction.applicationId)
      ? flatApplicationMaps.byId[flatLogicFunction.applicationId]
      : undefined;

    if (!isDefined(flatApplication)) {
      throw new LogicFunctionExecutionException(
        `Application not found for logic function ${logicFunctionId}`,
        LogicFunctionExecutionExceptionCode.LOGIC_FUNCTION_NOT_FOUND,
      );
    }

    return { flatApplication, flatLogicFunction, flatApplicationVariableMaps };
  }

  private async buildExecutionContext({
    workspaceId,
    retry,
    userId,
    userWorkspaceId,
  }: {
    workspaceId: string;
    retry: LogicFunctionRetryContext;
    userId: string | undefined;
    userWorkspaceId: string | undefined;
  }): Promise<LogicFunctionExecutionContext> {
    return {
      ...retry,
      workspaceId,
      userWorkspaceId: userWorkspaceId ?? null,
      workspaceMemberId: isDefined(userId)
        ? await this.resolveWorkspaceMemberId({ workspaceId, userId })
        : null,
    };
  }

  private async resolveWorkspaceMemberId({
    workspaceId,
    userId,
  }: {
    workspaceId: string;
    userId: string;
  }): Promise<string | null> {
    const { flatWorkspaceMemberMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatWorkspaceMemberMaps',
      ]);

    return resolveWorkspaceMemberIdForUser({ userId, flatWorkspaceMemberMaps });
  }

  private async getExecutionEnvVariables({
    workspaceId,
    flatApplication,
    flatApplicationVariableMaps,
    userId,
    userWorkspaceId,
    limits,
    workspaceDeletionRequestTimestamp,
    withheldServerVariableNames,
  }: {
    workspaceId: string;
    flatApplication: FlatApplication;
    flatApplicationVariableMaps: FlatApplicationVariableMaps;
    userId?: string;
    userWorkspaceId?: string;
    limits?: AccessLimit[];
    workspaceDeletionRequestTimestamp?: string;
    withheldServerVariableNames?: string[];
  }) {
    // Two tokens so a handler can choose per call which access it acts with.
    const hasTriggeringPerson = isDefined(userId) && isDefined(userWorkspaceId);

    const [applicationAccessToken, delegatedAccessToken] = await Promise.all([
      isDefined(workspaceDeletionRequestTimestamp)
        ? this.applicationTokenService.generateWorkspaceDeletionApplicationAccessToken(
            {
              workspaceId,
              applicationId: flatApplication.id,
              workspaceDeletionRequestTimestamp,
            },
          )
        : this.applicationTokenService.generateApplicationAccessToken({
            workspaceId,
            applicationId: flatApplication.id,
            limits,
          }),
      hasTriggeringPerson && !isDefined(workspaceDeletionRequestTimestamp)
        ? this.applicationTokenService.generateApplicationAccessToken({
            workspaceId,
            applicationId: flatApplication.id,
            userId,
            userWorkspaceId,
            limits,
          })
        : null,
    ]);

    const serverUrl =
      cleanServerUrl(this.twentyConfigService.get('SERVER_URL')) ?? '';
    const internalServerUrl = cleanServerUrl(
      this.twentyConfigService.get('SERVER_INTERNAL_URL'),
    );
    const functionsBaseUrl = await this.buildFunctionsBaseUrl({
      workspaceId,
      flatApplication,
    });
    const allowedOutboundHosts = buildAllowedOutboundHosts({
      declaredAllowedOutboundHosts: flatApplication.allowedOutboundHosts,
      twentyUrls: [serverUrl, internalServerUrl, functionsBaseUrl],
      // File downloads redirect to presigned URLs and uploads go straight to them.
      twentyHostnames: [
        await this.fileStorageDriverFactory
          .getCurrentDriver()
          .getPresignedUrlHostname(),
      ],
    });

    const { flatConnectionProviderMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatConnectionProviderMaps',
      ]);
    const { envVariables: serverVariables, secretKeys: secretServerKeys } =
      await this.applicationRegistrationVariableService.getServerEnvVariablesWithSecretKeys(
        {
          applicationRegistrationId: flatApplication.applicationRegistrationId,
        },
      );
    const workspaceVariables =
      await this.applicationVariableService.getServerEnvVariables({
        workspaceId,
        applicationId: flatApplication.id,
        flatApplicationVariableMaps,
      });
    const userVariables =
      await this.userApplicationVariableValueService.getServerEnvVariables({
        workspaceId,
        applicationId: flatApplication.id,
        flatApplicationVariableMaps,
        userWorkspaceId:
          hasTriggeringPerson && !isDefined(workspaceDeletionRequestTimestamp)
            ? userWorkspaceId
            : undefined,
      });
    const variables = removeOAuthClientSecretVariables({
      variables: {
        ...serverVariables,
        ...workspaceVariables,
        ...userVariables,
      },
      flatConnectionProviderMaps,
      applicationId: flatApplication.id,
      additionalClientSecretVariableNames: withheldServerVariableNames,
    });

    const envVariables: Record<string, string> = {
      ...variables,
      [DEFAULT_API_URL_NAME]: serverUrl,
      ...(isNonEmptyString(internalServerUrl)
        ? { [DEFAULT_INTERNAL_API_URL_NAME]: internalServerUrl }
        : {}),
      // Falls back to the application so cron schedules and install hooks work with nobody triggering.
      [DEFAULT_APP_ACCESS_TOKEN_NAME]: (
        delegatedAccessToken ?? applicationAccessToken
      ).token,
      [DEFAULT_APP_APPLICATION_ACCESS_TOKEN_NAME]: applicationAccessToken.token,
      [DEFAULT_API_KEY_NAME]: applicationAccessToken.token,
      [DEFAULT_FUNCTIONS_URL_NAME]: functionsBaseUrl ?? '',
      [DEFAULT_SERVER_ROUTES_URL_NAME]: isDefined(
        flatApplication.applicationRegistrationId,
      )
        ? `${serverUrl}/${SERVER_ROUTE_PATH}/${flatApplication.applicationRegistrationId}`
        : '',
      APPLICATION_ID: flatApplication.id,
      ...(isDefined(allowedOutboundHosts)
        ? {
            [ALLOWED_OUTBOUND_HOSTS_ENV_VARIABLE_NAME]:
              JSON.stringify(allowedOutboundHosts),
          }
        : {}),
    };

    const secretApplicationVariableKeys = (
      await this.applicationVariableService.findFlatApplicationVariables({
        workspaceId,
        applicationId: flatApplication.id,
        flatApplicationVariableMaps,
      })
    )
      .filter(({ isSecret }) => isSecret)
      .map(({ key }) => key);

    const secretKeys = new Set([
      ...secretServerKeys,
      ...secretApplicationVariableKeys,
      ...ENGINE_INJECTED_SECRET_ENV_VARIABLE_NAMES,
    ]);

    return {
      envVariables,
      secretValues: Object.entries(envVariables)
        .filter(([key]) => secretKeys.has(key))
        .map(([, value]) => value),
      allowedOutboundHosts,
    };
  }

  private async buildFunctionsBaseUrl({
    workspaceId,
    flatApplication,
  }: {
    workspaceId: string;
    flatApplication: FlatApplication;
  }): Promise<string | undefined> {
    const workspace = await this.workspaceRepository.findOne({
      where: { id: workspaceId },
      select: { subdomain: true },
      withDeleted: true,
    });

    if (!isDefined(workspace)) {
      return undefined;
    }

    return this.workspaceDomainsService.buildApplicationFunctionsBaseUrl({
      workspace: { id: workspaceId, subdomain: workspace.subdomain },
      flatApplication,
    });
  }

  private async publishLogicFunctionLogsToCli({
    result,
    flatApplication,
    flatLogicFunction,
    workspaceId,
  }: {
    result: LogicFunctionExecuteResult;
    workspaceId: string;
    flatLogicFunction: FlatLogicFunction;
    flatApplication: FlatApplication;
  }): Promise<void> {
    try {
      const isWatched = await this.eventLogLiveService.isWatched(
        workspaceId,
        SubscriptionChannel.LOGIC_FUNCTION_LOGS_CHANNEL,
      );

      if (!isWatched) {
        return;
      }

      await this.subscriptionService.publish({
        channel: SubscriptionChannel.LOGIC_FUNCTION_LOGS_CHANNEL,
        workspaceId,
        payload: {
          logicFunctionLogs: {
            logs: result.logs,
            id: flatLogicFunction.id,
            name: flatLogicFunction.name,
            universalIdentifier: flatLogicFunction.universalIdentifier,
            applicationId: flatApplication.id,
            applicationUniversalIdentifier: flatApplication.universalIdentifier,
          },
        },
      });
    } catch (error) {
      this.logger.error('Failed to publish logic function logs', error);
    }
  }

  private async handleExecutionResult({
    result,
    retry,
    flatApplication,
    flatLogicFunction,
    workspaceId,
    spenders,
  }: {
    result: LogicFunctionExecuteResult;
    retry: LogicFunctionRetryContext;
    workspaceId: string;
    flatLogicFunction: FlatLogicFunction;
    flatApplication: FlatApplication;
    spenders: UsageSpenders;
  }) {
    const executionId = v4();

    const isRetryScheduled = isLogicFunctionRetryScheduled({
      error: result.error,
      retry,
    });

    const logLines = [
      ...parseApplicationLogLines(result.logs),
      ...(isDefined(result.error)
        ? [
            buildLogicFunctionErrorLogLine({
              error: result.error,
              isRetryScheduled,
            }),
          ]
        : []),
    ];

    void this.eventLogEmitterService.recordApplicationLogs(
      logLines.map((line) => ({
        ...line,
        workspaceId,
        applicationId: flatApplication.id,
        applicationRegistrationId:
          flatApplication.applicationRegistrationId ?? '',
        applicationVersion: flatApplication.version ?? '',
        source: 'LOGIC_FUNCTION',
        logicFunctionId: flatLogicFunction.id,
        logicFunctionName: flatLogicFunction.name,
        executionId,
      })),
    );

    void this.eventLogEmitterService.recordApplicationMetricEvents([
      buildLogicFunctionRunMetricEvent({
        result,
        isRetryScheduled,
        flatApplication,
        flatLogicFunction,
        workspaceId,
      }),
    ]);

    void this.publishLogicFunctionLogsToCli({
      result,
      flatApplication,
      flatLogicFunction,
      workspaceId,
    });

    void this.eventLogEmitterService
      .createContext({
        workspaceId,
      })
      .insertWorkspaceEvent(LOGIC_FUNCTION_EXECUTED_EVENT, {
        duration: result.duration,
        status: result.status,
        ...(result.error && {
          errorType: result.error.errorType,
        }),
        functionId: flatLogicFunction.id,
        functionName: flatLogicFunction.name,
      });

    // Billing-exempt apps skip the invocation charge; their explicit chargeCredits and AI usage are still billed.
    await this.usageLimitQuotaService.charge({
      workspaceId,
      events: buildLogicFunctionExecutionUsage({
        durationMs: result.billedDurationMs,
        isBillingExempt: isBillingExemptApplication(
          flatApplication.universalIdentifier,
        ),
        resourceId: flatLogicFunction.id,
        spenders,
      }),
    });
  }
}
