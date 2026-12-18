import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { getAuthContextToCheckForApplication } from 'src/engine/permissions/application-access/utils/get-auth-context-to-check-for-application.util';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

export type LogicFunctionAccessDenial =
  | { type: 'applicationNotAuthorized'; applicationName: string }
  | { type: 'permissionFlagsNotGranted'; permissionFlagLabels: string[] };

type LogicFunctionAccessArgs = {
  workspaceId: string;
  authContext: WorkspaceAuthContext | undefined;
  flatLogicFunction: Pick<
    FlatLogicFunction,
    'applicationId' | 'requiredPermissionFlagUniversalIdentifiers'
  >;
};

@Injectable()
export class LogicFunctionPermissionService {
  constructor(
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly applicationAccessService: ApplicationAccessService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  async findAccessDenial(
    args: LogicFunctionAccessArgs,
  ): Promise<LogicFunctionAccessDenial | undefined> {
    const { workspaceId, authContext, flatLogicFunction } = args;

    const isApplicationAuthorized =
      await this.applicationAccessService.isApplicationAuthorized({
        workspaceId,
        authContext,
        applicationId: flatLogicFunction.applicationId,
      });

    if (!isApplicationAuthorized) {
      const { flatApplicationMaps } =
        await this.workspaceCacheService.getOrRecompute(workspaceId, [
          'flatApplicationMaps',
        ]);

      return {
        type: 'applicationNotAuthorized',
        applicationName:
          flatApplicationMaps.byId[flatLogicFunction.applicationId]?.name ??
          flatLogicFunction.applicationId,
      };
    }

    const permissionFlagLabels =
      await this.findRequiredPermissionFlagLabelsNotGranted(args);

    return permissionFlagLabels.length > 0
      ? { type: 'permissionFlagsNotGranted', permissionFlagLabels }
      : undefined;
  }

  async findGrantedLogicFunctions<
    TFlatLogicFunction extends LogicFunctionAccessArgs['flatLogicFunction'],
  >({
    workspaceId,
    authContext,
    flatLogicFunctions,
  }: Omit<LogicFunctionAccessArgs, 'flatLogicFunction'> & {
    flatLogicFunctions: TFlatLogicFunction[];
  }): Promise<TFlatLogicFunction[]> {
    const unauthorizedApplicationIds =
      await this.applicationAccessService.findUnauthorizedApplicationIds({
        workspaceId,
        authContext,
        applicationIds: flatLogicFunctions.map(
          ({ applicationId }) => applicationId,
        ),
      });

    const grantedLogicFunctions = await Promise.all(
      flatLogicFunctions
        .filter(
          ({ applicationId }) => !unauthorizedApplicationIds.has(applicationId),
        )
        .map(async (flatLogicFunction) => {
          const permissionFlagLabels =
            await this.findRequiredPermissionFlagLabelsNotGranted({
              workspaceId,
              authContext,
              flatLogicFunction,
            });

          return permissionFlagLabels.length > 0
            ? undefined
            : flatLogicFunction;
        }),
    );

    return grantedLogicFunctions.filter(isDefined);
  }

  // an undefined auth context holds no flag
  private async findRequiredPermissionFlagLabelsNotGranted({
    workspaceId,
    authContext,
    flatLogicFunction,
  }: LogicFunctionAccessArgs): Promise<string[]> {
    const requiredPermissionFlagUniversalIdentifiers =
      flatLogicFunction.requiredPermissionFlagUniversalIdentifiers ?? [];

    if (requiredPermissionFlagUniversalIdentifiers.length === 0) {
      return [];
    }

    const authContextToCheck = isDefined(authContext)
      ? getAuthContextToCheckForApplication({
          authContext,
          applicationId: flatLogicFunction.applicationId,
        })
      : undefined;

    // the application's own token is exempt for its own functions
    if (isDefined(authContext) && !isDefined(authContextToCheck)) {
      return [];
    }

    const notGrantedPermissionFlagUniversalIdentifiers =
      await this.settingPermissionsService.findPermissionFlagUniversalIdentifiersNotGranted(
        {
          authContext: authContextToCheck,
          permissionFlagUniversalIdentifiers:
            requiredPermissionFlagUniversalIdentifiers,
        },
      );

    if (notGrantedPermissionFlagUniversalIdentifiers.length === 0) {
      return [];
    }

    const { flatPermissionFlagMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatPermissionFlagMaps',
      ]);

    return notGrantedPermissionFlagUniversalIdentifiers.map(
      (universalIdentifier) =>
        flatPermissionFlagMaps.byUniversalIdentifier[universalIdentifier]
          ?.label ?? universalIdentifier,
    );
  }
}
