import { Injectable, Logger } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { Request } from 'express';
import { match } from 'path-to-regexp';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';
import { IsNull, Not } from 'typeorm';
import { HTTPMethod } from 'twenty-shared/types';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { buildWorkspaceAuthContextFromRequest } from 'src/engine/core-modules/auth/utils/build-workspace-auth-context-from-request.util';
import { AuthException } from 'src/engine/core-modules/auth/auth.exception';
import { isUsageRefusedError } from 'src/engine/core-modules/billing/utils/is-usage-refused-error.util';
import { AccessTokenService } from 'src/engine/core-modules/auth/token/services/access-token.service';
import { type RawAuthContext } from 'src/engine/core-modules/auth/types/raw-auth-context.type';
import { WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import {
  getHostnameFromUrlOrUndefined,
  isHostUnderPublicFunctionDomain,
} from 'src/engine/core-modules/domain/domain-server-config/utils/public-function-domain.util';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import {
  RouteTriggerException,
  RouteTriggerExceptionCode,
} from 'src/engine/core-modules/logic-function/logic-function-trigger/triggers/route/exceptions/route-trigger.exception';
import { RouteTriggerIpThrottlerService } from 'src/engine/core-modules/logic-function/logic-function-trigger/triggers/route/route-trigger-ip-throttler.service';
import { LogicFunctionTriggerService } from 'src/engine/core-modules/logic-function/logic-function-trigger/logic-function-trigger.service';
import { type RouteTriggerResponse } from 'src/engine/core-modules/logic-function/logic-function-trigger/triggers/route/utils/route-trigger-response.util';
import { sanitizeRouteTriggerPath } from 'src/engine/core-modules/logic-function/logic-function-trigger/triggers/route/utils/sanitize-route-trigger-path.util';
import {
  LogicFunctionException,
  LogicFunctionExceptionCode,
} from 'src/engine/metadata-modules/logic-function/logic-function.exception';
import { LogicFunctionEntity } from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import {
  LogicFunctionExecutionException,
  LogicFunctionExecutionExceptionCode,
} from 'src/engine/core-modules/logic-function/logic-function-executor/logic-function-executor.service';
import { PermissionsException } from 'src/engine/permissions/permissions.exception';
import { removeLogicFunctionErrorCauses } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/remove-logic-function-error-causes.util';
import { CustomException } from 'src/utils/custom-exception';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';

type RouteTriggerWorkspace = Pick<
  WorkspaceEntity,
  'activationStatus' | 'id' | 'subdomain'
>;

type RouteTriggerRequestContext = {
  workspace: RouteTriggerWorkspace;
  applicationId: string | null;
  isPublicDomain: boolean;
  authenticationContext: RawAuthContext | undefined;
};

@Injectable()
export class RouteTriggerService {
  private readonly logger = new Logger(RouteTriggerService.name);

  constructor(
    private readonly accessTokenService: AccessTokenService,
    private readonly logicFunctionTriggerService: LogicFunctionTriggerService,
    private readonly workspaceDomainsService: WorkspaceDomainsService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly routeTriggerIpThrottlerService: RouteTriggerIpThrottlerService,
    @InjectWorkspaceScopedRepository(LogicFunctionEntity)
    private readonly logicFunctionRepository: WorkspaceScopedRepository<LogicFunctionEntity>,
  ) {}

  private async resolveAuthenticationContextForWorkspaceFallback({
    request,
    workspaceFromHost,
  }: {
    request: Request;
    workspaceFromHost: RouteTriggerWorkspace | undefined;
  }): Promise<RawAuthContext | undefined> {
    if (
      isDefined(workspaceFromHost) ||
      !isNonEmptyString(request.headers.authorization)
    ) {
      return undefined;
    }

    try {
      return await this.accessTokenService.validateTokenByRequest(request);
    } catch (error) {
      if (error instanceof AuthException) {
        return undefined;
      }

      throw error;
    }
  }

  private async resolveRouteTriggerRequestContextOrFail(
    request: Request,
  ): Promise<RouteTriggerRequestContext> {
    const host = `${request.protocol}://${request.get('host')}`;

    const {
      workspace: workspaceFromHost,
      publicDomain,
      isPublicDomain,
    } = await this.workspaceDomainsService.resolveWorkspaceAndPublicDomain(
      host,
    );

    const authenticationContext =
      await this.resolveAuthenticationContextForWorkspaceFallback({
        request,
        workspaceFromHost,
      });

    const workspace = workspaceFromHost ?? authenticationContext?.workspace;

    assertIsDefinedOrThrow(
      workspace,
      new RouteTriggerException(
        'Workspace not found',
        RouteTriggerExceptionCode.WORKSPACE_NOT_FOUND,
      ),
    );

    if (workspace.activationStatus === WorkspaceActivationStatus.SUSPENDED) {
      throw new RouteTriggerException(
        'Workspace is suspended',
        RouteTriggerExceptionCode.WORKSPACE_SUSPENDED,
      );
    }

    return {
      workspace,
      applicationId: publicDomain?.applicationId ?? null,
      isPublicDomain,
      authenticationContext,
    };
  }

  private findLogicFunctionWithPathParamsOrFail({
    httpMethod,
    logicFunctionsWithHttpRouteTrigger,
    requestPath,
  }: {
    httpMethod: HTTPMethod;
    logicFunctionsWithHttpRouteTrigger: LogicFunctionEntity[];
    requestPath: string;
  }): {
    logicFunction: LogicFunctionEntity;
    pathParams: Partial<Record<string, string | string[]>>;
  } {
    for (const logicFunction of logicFunctionsWithHttpRouteTrigger) {
      const httpRouteSettings = logicFunction.httpRouteTriggerSettings;

      if (
        !isDefined(httpRouteSettings) ||
        httpRouteSettings.httpMethod !== httpMethod
      ) {
        continue;
      }

      const routeMatcher = match(httpRouteSettings.path, {
        decode: decodeURIComponent,
      });
      const routeMatched = routeMatcher(requestPath);

      if (routeMatched) {
        return {
          logicFunction,
          pathParams: routeMatched.params,
        };
      }
    }

    throw new RouteTriggerException(
      'No Route trigger found',
      RouteTriggerExceptionCode.TRIGGER_NOT_FOUND,
    );
  }

  private assertLegacyRouteIsServableOrThrow({
    logicFunction,
    workspace,
    isPublicDomain,
  }: {
    logicFunction: LogicFunctionEntity;
    workspace: RouteTriggerWorkspace;
    isPublicDomain: boolean;
  }) {
    if (isPublicDomain) {
      return;
    }

    const cutoffIso = this.twentyConfigService.get(
      'LOGIC_FUNCTION_LEGACY_ROUTE_CUTOFF',
    );

    if (!isNonEmptyString(cutoffIso)) {
      return;
    }

    const publicFunctionUrl =
      this.workspaceDomainsService.buildPublicFunctionUrl({
        workspace,
        path: logicFunction.httpRouteTriggerSettings?.path ?? '/',
      });

    if (!isDefined(publicFunctionUrl)) {
      return;
    }

    const cutoffDate = new Date(cutoffIso);

    if (Number.isNaN(cutoffDate.getTime())) {
      return;
    }

    if (logicFunction.createdAt.getTime() >= cutoffDate.getTime()) {
      this.logger.warn(
        `Logic function ${logicFunction.id} was requested on the deprecated /s/ route but is only served on ${publicFunctionUrl}`,
      );

      throw new RouteTriggerException(
        `Logic function ${logicFunction.id} is no longer served on the legacy /s/ route`,
        RouteTriggerExceptionCode.LEGACY_ROUTE_DEPRECATED,
        {
          userFriendlyMessage: msg`This endpoint has moved. Call it at ${publicFunctionUrl} instead.`,
        },
      );
    }
  }

  private async authenticateRouteCallerOrThrow({
    request,
    authenticationContext,
    workspaceId,
  }: {
    request: Request;
    authenticationContext: RawAuthContext | undefined;
    workspaceId: string;
  }): Promise<WorkspaceAuthContext> {
    const routeAuthenticationContext =
      authenticationContext ??
      (await this.accessTokenService.validateTokenByRequest(request));

    if (!isDefined(routeAuthenticationContext.workspace)) {
      throw new RouteTriggerException(
        'Workspace not found',
        RouteTriggerExceptionCode.WORKSPACE_NOT_FOUND,
      );
    }

    if (routeAuthenticationContext.workspace.id !== workspaceId) {
      throw new RouteTriggerException(
        'You are not authorized',
        RouteTriggerExceptionCode.FORBIDDEN_EXCEPTION,
      );
    }

    // Routes authenticate the caller themselves, behind no AccessPolicyGuard
    if (isDefined(routeAuthenticationContext.agentId)) {
      throw new RouteTriggerException(
        'This token is only accepted by MCP',
        RouteTriggerExceptionCode.FORBIDDEN_EXCEPTION,
      );
    }

    return buildWorkspaceAuthContextFromRequest(routeAuthenticationContext);
  }

  private mapErrorToRouteTriggerCode(
    error: unknown,
  ): RouteTriggerExceptionCode {
    if (error instanceof LogicFunctionExecutionException) {
      switch (error.code) {
        case LogicFunctionExecutionExceptionCode.LOGIC_FUNCTION_NOT_FOUND:
          return RouteTriggerExceptionCode.LOGIC_FUNCTION_NOT_FOUND;
        case LogicFunctionExecutionExceptionCode.RATE_LIMIT_EXCEEDED:
          return RouteTriggerExceptionCode.RATE_LIMIT_EXCEEDED;
      }
    }

    if (error instanceof PermissionsException) {
      return RouteTriggerExceptionCode.FORBIDDEN_EXCEPTION;
    }

    if (error instanceof LogicFunctionException) {
      switch (error.code) {
        case LogicFunctionExceptionCode.LOGIC_FUNCTION_NOT_FOUND:
          return RouteTriggerExceptionCode.LOGIC_FUNCTION_NOT_FOUND;
        case LogicFunctionExceptionCode.LOGIC_FUNCTION_DISABLED:
          return RouteTriggerExceptionCode.FORBIDDEN_EXCEPTION;
        case LogicFunctionExceptionCode.LOGIC_FUNCTION_WORKSPACE_SUSPENDED:
          return RouteTriggerExceptionCode.WORKSPACE_SUSPENDED;
        case LogicFunctionExceptionCode.LOGIC_FUNCTION_DEPENDENCIES_SIZE_EXCEEDED:
          return RouteTriggerExceptionCode.LOGIC_FUNCTION_DEPENDENCIES_SIZE_EXCEEDED;
      }
    }

    return RouteTriggerExceptionCode.ROUTE_TRIGGER_PLATFORM_ERROR;
  }

  async handle({
    request,
    httpMethod,
  }: {
    request: Request;
    httpMethod: HTTPMethod;
  }): Promise<{
    response: RouteTriggerResponse;
    isPublicDomain: boolean;
    sandboxDocument: boolean;
  }> {
    const { workspace, applicationId, isPublicDomain, authenticationContext } =
      await this.resolveRouteTriggerRequestContextOrFail(request);

    // Before the route lookup so a flood from one client stops short of the database
    await this.routeTriggerIpThrottlerService.throttleWorkspaceOrThrow({
      workspaceId: workspace.id,
      clientIp: request.ip,
    });

    const logicFunctionsWithHttpRouteTrigger =
      await this.logicFunctionRepository.find(workspace.id, {
        where: {
          httpRouteTriggerSettings: Not(IsNull()),
          ...(isDefined(applicationId) ? { applicationId } : {}),
        },
      });

    const { logicFunction, pathParams } =
      this.findLogicFunctionWithPathParamsOrFail({
        httpMethod,
        logicFunctionsWithHttpRouteTrigger,
        requestPath: sanitizeRouteTriggerPath(request.path),
      });

    this.assertLegacyRouteIsServableOrThrow({
      logicFunction,
      workspace,
      isPublicDomain,
    });

    const httpRouteSettings = logicFunction.httpRouteTriggerSettings;

    if (!httpRouteSettings?.isAuthRequired) {
      await this.routeTriggerIpThrottlerService.throttlePublicRouteOrThrow({
        workspaceId: workspace.id,
        logicFunctionId: logicFunction.id,
        clientIp: request.ip,
        rateLimit: httpRouteSettings?.rateLimit,
      });
    }

    const authContext = httpRouteSettings?.isAuthRequired
      ? await this.authenticateRouteCallerOrThrow({
          request,
          authenticationContext,
          workspaceId: workspace.id,
        })
      : buildSystemAuthContext(workspace.id);

    let outcome;

    try {
      outcome = await this.logicFunctionTriggerService.run({
        logicFunction,
        request,
        pathParameters: pathParams,
        forwardedRequestHeaders:
          httpRouteSettings?.forwardedRequestHeaders ?? [],
        forwardAllHeaders: isPublicDomain,
        authContext,
      });
    } catch (error) {
      if (
        error instanceof RouteTriggerException ||
        isUsageRefusedError(error)
      ) {
        throw error;
      }

      this.logger.error(
        `Unexpected error executing logic function ${logicFunction.id}: ${error instanceof Error ? error.message : String(error)}`,
        error instanceof Error ? error.stack : undefined,
      );

      const code = this.mapErrorToRouteTriggerCode(error);

      throw new RouteTriggerException(
        `Logic function execution failed for ${logicFunction.id}`,
        code,
        {
          userFriendlyMessage:
            error instanceof CustomException
              ? error.userFriendlyMessage
              : undefined,
        },
      );
    }

    if (outcome.kind === 'userError') {
      throw new RouteTriggerException(
        removeLogicFunctionErrorCauses(outcome.errorMessage),
        RouteTriggerExceptionCode.ROUTE_TRIGGER_USER_UNCAUGHT_ERROR,
      );
    }

    const isSharedPublicDomain = isHostUnderPublicFunctionDomain({
      host: request.get('host'),
      publicDomainBaseHostname: getHostnameFromUrlOrUndefined(
        this.twentyConfigService.get('PUBLIC_DOMAIN_URL'),
      ),
    });

    return {
      response: outcome.response,
      isPublicDomain,
      sandboxDocument: !isPublicDomain || isSharedPublicDomain,
    };
  }
}
