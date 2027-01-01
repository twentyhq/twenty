import { ItemPermissionFlag } from 'twenty-shared/constants';
import {
  UseFilters,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';
import {
  Args,
  Mutation,
  Parent,
  Query,
  ResolveField,
  Subscription,
} from '@nestjs/graphql';

import graphqlTypeJson from 'graphql-type-json';
import { type TriggerType } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { AuthContext } from 'src/engine/decorators/auth/auth-context.decorator';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { ApplicationExceptionFilter } from 'src/engine/core-modules/application/application-exception-filter';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { isApplicationInCallingApplicationScope } from 'src/engine/core-modules/application/utils/is-application-in-calling-application-scope.util';
import { PreventNestToAutoLogGraphqlErrorsFilter } from 'src/engine/core-modules/graphql/filters/prevent-nest-to-auto-log-graphql-errors.filter';
import { ResolverValidationPipe } from 'src/engine/core-modules/graphql/pipes/resolver-validation.pipe';
import { UsageLimitGraphqlApiExceptionFilter } from 'src/engine/core-modules/usage-limit/filters/usage-limit-graphql-api-exception.filter';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { ApplicationTargetArg } from 'src/engine/decorators/auth/application-target-arg.decorator';
import { AuthApplication } from 'src/engine/decorators/auth/auth-application.decorator';
import { AuthUserWorkspaceId } from 'src/engine/decorators/auth/auth-user-workspace-id.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AllowSuspendedWorkspace } from 'src/engine/decorators/auth/allow-suspended-workspace.decorator';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { CreateLogicFunctionFromSourceInput } from 'src/engine/metadata-modules/logic-function/dtos/create-logic-function-from-source.input';
import { ExecuteOneLogicFunctionInput } from 'src/engine/metadata-modules/logic-function/dtos/execute-logic-function.input';
import { LogicFunctionExecutionResultDTO } from 'src/engine/metadata-modules/logic-function/dtos/logic-function-execution-result.dto';
import { LogicFunctionIdInput } from 'src/engine/metadata-modules/logic-function/dtos/logic-function-id.input';
import { LogicFunctionLogsDTO } from 'src/engine/metadata-modules/logic-function/dtos/logic-function-logs.dto';
import { LogicFunctionLogsInput } from 'src/engine/metadata-modules/logic-function/dtos/logic-function-logs.input';
import { LogicFunctionDTO } from 'src/engine/metadata-modules/logic-function/dtos/logic-function.dto';
import { UpdateLogicFunctionFromSourceInput } from 'src/engine/metadata-modules/logic-function/dtos/update-logic-function-from-source.input';
import { LogicFunctionFromSourceHelperService } from 'src/engine/metadata-modules/logic-function/services/logic-function-from-source-helper.service';
import { LogicFunctionFromSourceService } from 'src/engine/metadata-modules/logic-function/services/logic-function-from-source.service';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';
import { findFlatLogicFunctionOrThrow } from 'src/engine/metadata-modules/logic-function/utils/find-flat-logic-function-or-throw.util';
import { fromFlatLogicFunctionToLogicFunctionDto } from 'src/engine/metadata-modules/logic-function/utils/from-flat-logic-function-to-logic-function-dto.util';
import { GraphqlTriggerType } from 'src/engine/metadata-modules/trigger/enums/graphql-trigger-type.enum';
import { PermissionsGraphqlApiExceptionFilter } from 'src/engine/permissions/utils/permissions-graphql-api-exception.filter';
import { logicFunctionGraphQLApiExceptionHandler } from 'src/engine/metadata-modules/logic-function/utils/logic-function-graphql-api-exception-handler.utils';
import { APPLICATION_KEEPALIVE_INTERVAL_MS } from 'src/engine/subscriptions/constants/application-keepalive-interval-ms.constant';
import { SubscriptionChannel } from 'src/engine/subscriptions/enums/subscription-channel.enum';
import { SubscriberMembershipService } from 'src/engine/subscriptions/subscriber-membership.service';
import { SubscriptionService } from 'src/engine/subscriptions/subscription.service';
import { wrapAsyncIteratorWithLifecycle } from 'src/engine/subscriptions/utils/wrap-async-iterator-with-lifecycle';
import { EventLogLiveService } from 'src/engine/core-modules/event-logs/live/event-log-live.service';
import { ApplicationTargetGuard } from 'src/engine/guards/application-target.guard';
import { WorkspaceMigrationGraphqlApiExceptionInterceptor } from 'src/engine/workspace-manager/workspace-migration/interceptors/workspace-migration-graphql-api-exception.interceptor';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';
import { type AuthPrincipalGuardConfig } from 'src/engine/guards/types/auth-principal-guard-config.type';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';

const LOGIC_FUNCTION_LIST_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: {
      standard: true,
      impersonated: true,
      playground: true,
      workspaceAgnostic: false,
    },
    apiKey: true,
    oauthClient: true,
    application: true,
  },
  requiredPermissionFlags: [],
};

const LOGIC_FUNCTION_AUTH_PRINCIPALS: AuthPrincipalGuardConfig = {
  userSession: {
    standard: true,
    impersonated: true,
    playground: true,
    workspaceAgnostic: false,
  },
  apiKey: true,
  oauthClient: true,
  application: true,
};

const LOGIC_FUNCTION_READ_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: LOGIC_FUNCTION_AUTH_PRINCIPALS,
  requiredPermissionFlags: [ItemPermissionFlag.LOGIC_FUNCTION_READ],
};

const LOGIC_FUNCTION_RUN_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: LOGIC_FUNCTION_AUTH_PRINCIPALS,
  requiredPermissionFlags: [ItemPermissionFlag.LOGIC_FUNCTION_RUN],
};

const LOGIC_FUNCTION_UPDATE_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: LOGIC_FUNCTION_AUTH_PRINCIPALS,
  requiredPermissionFlags: [ItemPermissionFlag.LOGIC_FUNCTION_UPDATE],
};

const LOGIC_FUNCTION_WRITE_AUTH_PRINCIPALS: AuthPrincipalGuardConfig = {
  userSession: {
    standard: true,
    impersonated: true,
    playground: true,
    workspaceAgnostic: false,
  },
  apiKey: true,
  oauthClient: true,
  application: false,
};

const LOGIC_FUNCTION_DELETE_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: LOGIC_FUNCTION_WRITE_AUTH_PRINCIPALS,
  requiredPermissionFlags: [ItemPermissionFlag.LOGIC_FUNCTION_DELETE],
};

const LOGIC_FUNCTION_CREATE_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: LOGIC_FUNCTION_WRITE_AUTH_PRINCIPALS,
  requiredPermissionFlags: [ItemPermissionFlag.LOGIC_FUNCTION_CREATE],
};

@UseInterceptors(WorkspaceMigrationGraphqlApiExceptionInterceptor)
@MetadataResolver(() => LogicFunctionDTO)
@UsePipes(ResolverValidationPipe)
@UseFilters(
  UsageLimitGraphqlApiExceptionFilter,
  PreventNestToAutoLogGraphqlErrorsFilter,
  ApplicationExceptionFilter,
  AuthGraphqlApiExceptionFilter,
  PermissionsGraphqlApiExceptionFilter,
)
export class LogicFunctionResolver {
  constructor(
    private readonly logicFunctionFromSourceService: LogicFunctionFromSourceService,
    private readonly logicFunctionFromSourceHelperService: LogicFunctionFromSourceHelperService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly subscriptionService: SubscriptionService,
    private readonly eventLogLiveService: EventLogLiveService,
    private readonly subscriberMembershipService: SubscriberMembershipService,
    private readonly applicationAccessService: ApplicationAccessService,
  ) {}

  @Query(() => LogicFunctionDTO)
  @UseGuards(
    AccessPolicyGuard(LOGIC_FUNCTION_LIST_ACCESS_POLICY),
    ApplicationTargetGuard,
  )
  async findOneLogicFunction(
    @ApplicationTargetArg<LogicFunctionIdInput>('input', {
      kind: 'applicationOwnedEntity',
      metadataName: 'logicFunction',
      idKey: 'id',
      requireApplicationRegistrationOwnership: false,
    })
    { id }: LogicFunctionIdInput,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<LogicFunctionDTO> {
    try {
      const { flatLogicFunctionMaps } =
        await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
          {
            workspaceId,
            flatMapsKeys: ['flatLogicFunctionMaps'],
          },
        );

      const flatLogicFunction = findFlatLogicFunctionOrThrow({
        id,
        flatLogicFunctionMaps,
      });

      return fromFlatLogicFunctionToLogicFunctionDto(flatLogicFunction);
    } catch (error) {
      return logicFunctionGraphQLApiExceptionHandler(error);
    }
  }

  @Query(() => [LogicFunctionDTO])
  @UseGuards(AccessPolicyGuard(LOGIC_FUNCTION_LIST_ACCESS_POLICY))
  @AllowSuspendedWorkspace()
  async findManyLogicFunctions(
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
    @AuthContext() authContext: WorkspaceAuthContext,
    @AuthApplication({ allowUndefined: true })
    callingApplication: FlatApplication | undefined,
  ): Promise<LogicFunctionDTO[]> {
    try {
      const { flatLogicFunctionMaps } =
        await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
          {
            workspaceId,
            flatMapsKeys: ['flatLogicFunctionMaps'],
          },
        );

      const flatLogicFunctions =
        await this.applicationAccessService.filterReachable({
          items: Object.values(
            flatLogicFunctionMaps.byUniversalIdentifier,
          ).filter(
            (flatLogicFunction): flatLogicFunction is FlatLogicFunction =>
              isDefined(flatLogicFunction) &&
              !isDefined(flatLogicFunction.deletedAt),
          ),
          authContext,
          callingApplication,
          operation: 'read',
        });

      return flatLogicFunctions.map((flatLogicFunction) =>
        fromFlatLogicFunctionToLogicFunctionDto(flatLogicFunction),
      );
    } catch (error) {
      return logicFunctionGraphQLApiExceptionHandler(error);
    }
  }

  @ResolveField(() => Boolean, { nullable: true })
  @UseGuards(NoPermissionGuard)
  async canRunOnDemand(
    @Parent() { id }: Pick<LogicFunctionDTO, 'id'>,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<boolean> {
    try {
      return await this.logicFunctionFromSourceHelperService.isLogicFunctionRunnableOnDemand(
        { id, workspaceId },
      );
    } catch (error) {
      return logicFunctionGraphQLApiExceptionHandler(error);
    }
  }

  @ResolveField(() => [GraphqlTriggerType])
  @UseGuards(NoPermissionGuard)
  async triggerTypes(
    @Parent() { id }: Pick<LogicFunctionDTO, 'id'>,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<TriggerType[]> {
    const { flatTriggerMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        { workspaceId, flatMapsKeys: ['flatTriggerMaps'] },
      );

    return [
      ...new Set(
        Object.values(flatTriggerMaps.byUniversalIdentifier)
          .filter(isDefined)
          .filter(({ logicFunctionId }) => logicFunctionId === id)
          .map(({ type }) => type),
      ),
    ];
  }

  @Query(() => graphqlTypeJson)
  @UseGuards(AccessPolicyGuard(LOGIC_FUNCTION_READ_ACCESS_POLICY))
  async getAvailablePackages(
    @Args('input') { id }: LogicFunctionIdInput,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ) {
    try {
      const { flatLogicFunctionMaps, flatApplicationMaps } =
        await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
          {
            workspaceId,
            flatMapsKeys: ['flatLogicFunctionMaps', 'flatApplicationMaps'],
          },
        );

      const logicFunctionUniversalIdentifier =
        flatLogicFunctionMaps.universalIdentifierById[id];

      if (!logicFunctionUniversalIdentifier) {
        return {};
      }

      const logicFunction =
        flatLogicFunctionMaps.byUniversalIdentifier[
          logicFunctionUniversalIdentifier
        ];

      if (!logicFunction) {
        return {};
      }

      const application = flatApplicationMaps.byId[logicFunction.applicationId];

      return application?.availablePackages ?? {};
    } catch (error) {
      return logicFunctionGraphQLApiExceptionHandler(error);
    }
  }

  @Mutation(() => LogicFunctionDTO)
  @UseGuards(AccessPolicyGuard(LOGIC_FUNCTION_DELETE_ACCESS_POLICY))
  async deleteOneLogicFunction(
    @Args('input') { id }: LogicFunctionIdInput,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<LogicFunctionDTO> {
    try {
      await this.logicFunctionFromSourceHelperService.findWorkspaceCustomLogicFunctionOrThrow(
        { id, workspaceId },
      );

      return await this.logicFunctionFromSourceService.deleteOneWithSource({
        id,
        workspaceId,
      });
    } catch (error) {
      return logicFunctionGraphQLApiExceptionHandler(error);
    }
  }

  @Mutation(() => LogicFunctionDTO)
  @UseGuards(AccessPolicyGuard(LOGIC_FUNCTION_CREATE_ACCESS_POLICY))
  async createOneLogicFunction(
    @Args('input') input: CreateLogicFunctionFromSourceInput,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<LogicFunctionDTO> {
    try {
      return await this.logicFunctionFromSourceService.createOneFromSource({
        input,
        workspaceId,
      });
    } catch (error) {
      return logicFunctionGraphQLApiExceptionHandler(error);
    }
  }

  @Mutation(() => LogicFunctionExecutionResultDTO)
  @UseGuards(
    AccessPolicyGuard(LOGIC_FUNCTION_RUN_ACCESS_POLICY),
    ApplicationTargetGuard,
  )
  async executeOneLogicFunction(
    @ApplicationTargetArg<ExecuteOneLogicFunctionInput>('input', {
      kind: 'applicationOwnedEntity',
      metadataName: 'logicFunction',
      idKey: 'id',
      requireApplicationRegistrationOwnership: false,
    })
    { id, payload }: ExecuteOneLogicFunctionInput,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
    @AuthContext() authContext: WorkspaceAuthContext,
  ): Promise<LogicFunctionExecutionResultDTO> {
    try {
      return await this.logicFunctionFromSourceService.executeOneFromSource({
        id,
        payload,
        workspaceId,
        authContext,
      });
    } catch (error) {
      return logicFunctionGraphQLApiExceptionHandler(error);
    }
  }

  @Query(() => String, { nullable: true })
  @UseGuards(
    AccessPolicyGuard(LOGIC_FUNCTION_READ_ACCESS_POLICY),
    ApplicationTargetGuard,
  )
  async getLogicFunctionSourceCode(
    @ApplicationTargetArg<LogicFunctionIdInput>('input', {
      kind: 'applicationOwnedEntity',
      metadataName: 'logicFunction',
      idKey: 'id',
      requireApplicationRegistrationOwnership: false,
    })
    { id }: LogicFunctionIdInput,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ) {
    try {
      return await this.logicFunctionFromSourceService.getSourceCode({
        id,
        workspaceId,
      });
    } catch (error) {
      return logicFunctionGraphQLApiExceptionHandler(error);
    }
  }

  @Mutation(() => Boolean)
  @UseGuards(
    AccessPolicyGuard(LOGIC_FUNCTION_UPDATE_ACCESS_POLICY),
    ApplicationTargetGuard,
  )
  async updateOneLogicFunction(
    @ApplicationTargetArg<UpdateLogicFunctionFromSourceInput>('input', {
      kind: 'applicationOwnedEntity',
      metadataName: 'logicFunction',
      idKey: 'id',
      requireApplicationRegistrationOwnership: false,
    })
    updateLogicFunctionFromSourceInput: UpdateLogicFunctionFromSourceInput,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<boolean> {
    try {
      await this.logicFunctionFromSourceService.updateOneFromSource({
        updateLogicFunctionFromSourceInput,
        workspaceId,
      });

      return true;
    } catch (error) {
      return logicFunctionGraphQLApiExceptionHandler(error);
    }
  }

  @Subscription(() => LogicFunctionLogsDTO, {
    filter: (
      payload: { logicFunctionLogs: LogicFunctionLogsDTO },
      variables: { input: LogicFunctionLogsInput },
    ) => {
      const { logicFunctionLogs } = payload;
      const {
        id,
        universalIdentifier,
        applicationId,
        applicationUniversalIdentifier,
        name,
      } = logicFunctionLogs;
      const {
        id: inputId,
        universalIdentifier: inputUniversalIdentifier,
        name: inputName,
        applicationId: inputApplicationId,
        applicationUniversalIdentifier: inputApplicationUniversalIdentifier,
      } = variables.input;

      return (
        (!isDefined(inputId) || inputId === id) &&
        (!isDefined(inputUniversalIdentifier) ||
          inputUniversalIdentifier === universalIdentifier) &&
        (!isDefined(inputName) || inputName === name) &&
        (!isDefined(inputApplicationId) ||
          inputApplicationId === applicationId) &&
        (!isDefined(inputApplicationUniversalIdentifier) ||
          inputApplicationUniversalIdentifier ===
            applicationUniversalIdentifier)
      );
    },
  })
  @UseGuards(AccessPolicyGuard(LOGIC_FUNCTION_READ_ACCESS_POLICY))
  async logicFunctionLogs(
    @Args('input') _: LogicFunctionLogsInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthApplication({ allowUndefined: true })
    callingApplication: FlatApplication | undefined,
    @AuthUserWorkspaceId({ allowUndefined: true })
    userWorkspaceId: string | undefined,
  ) {
    // Register CLI presence (refreshed by the heartbeat) so the executor only publishes when watched.
    await this.eventLogLiveService.markWatched(
      workspace.id,
      SubscriptionChannel.LOGIC_FUNCTION_LOGS_CHANNEL,
    );

    const iterator = await this.subscriptionService.subscribe<{
      logicFunctionLogs: LogicFunctionLogsDTO;
    }>({
      channel: SubscriptionChannel.LOGIC_FUNCTION_LOGS_CHANNEL,
      workspaceId: workspace.id,
      mapPayload: (payload) =>
        isApplicationInCallingApplicationScope({
          callingApplication,
          applicationId: payload.logicFunctionLogs.applicationId,
          operation: 'read',
          workspaceCustomApplicationId: workspace.workspaceCustomApplicationId,
        })
          ? payload
          : undefined,
    });

    return wrapAsyncIteratorWithLifecycle(() => iterator, {
      shouldClose: () =>
        this.subscriberMembershipService.hasEnded(userWorkspaceId),
      onHeartbeat: async () => {
        await this.eventLogLiveService.markWatched(
          workspace.id,
          SubscriptionChannel.LOGIC_FUNCTION_LOGS_CHANNEL,
        );

        return true;
      },
      heartbeatIntervalMs: APPLICATION_KEEPALIVE_INTERVAL_MS,
    });
  }
}
