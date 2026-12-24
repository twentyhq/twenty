import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';
import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type CheckedFlatLogicFunction = Pick<
  FlatLogicFunction,
  'name' | 'applicationId' | 'requiredPermissionFlagUniversalIdentifiers'
>;

// A caller needs the function's application and the flags it requires
@Injectable()
export class LogicFunctionPermissionService {
  constructor(
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly applicationAccessService: ApplicationAccessService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  async assertCanInvokeOrThrow({
    authContext,
    flatLogicFunction,
  }: {
    authContext: WorkspaceAuthContext;
    flatLogicFunction: CheckedFlatLogicFunction;
  }): Promise<void> {
    await this.applicationAccessService.assertApplicationsAreAuthorizedOrThrow({
      authContext,
      applicationIds: [flatLogicFunction.applicationId],
    });

    const notGrantedPermissionFlagUniversalIdentifiers =
      await this.findRequiredPermissionFlagUniversalIdentifiersNotGranted({
        authContext,
        flatLogicFunction,
      });

    if (notGrantedPermissionFlagUniversalIdentifiers.length === 0) {
      return;
    }

    const { flatPermissionFlagMaps } =
      await this.workspaceCacheService.getOrRecompute(
        authContext.workspace.id,
        ['flatPermissionFlagMaps'],
      );
    const permissionFlagLabels = notGrantedPermissionFlagUniversalIdentifiers
      .map(
        (universalIdentifier) =>
          findFlatEntityByUniversalIdentifierOrThrow({
            flatEntityMaps: flatPermissionFlagMaps,
            universalIdentifier,
          }).label,
      )
      .join(', ');
    const logicFunctionName = flatLogicFunction.name;

    throw new PermissionsException(
      `${logicFunctionName} requires the permissions ${permissionFlagLabels}, which the caller's role does not grant`,
      PermissionsExceptionCode.PERMISSION_FLAG_NOT_GRANTED,
      {
        userFriendlyMessage: msg`Your role does not grant the permissions ${logicFunctionName} requires: ${permissionFlagLabels}`,
      },
    );
  }

  async findGrantedLogicFunctions<
    TFlatLogicFunction extends CheckedFlatLogicFunction,
  >({
    authContext,
    flatLogicFunctions,
  }: {
    authContext: WorkspaceAuthContext;
    flatLogicFunctions: TFlatLogicFunction[];
  }): Promise<TFlatLogicFunction[]> {
    const unauthorizedApplicationIds =
      await this.applicationAccessService.findUnauthorizedApplicationIds({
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
          const notGrantedPermissionFlagUniversalIdentifiers =
            await this.findRequiredPermissionFlagUniversalIdentifiersNotGranted(
              { authContext, flatLogicFunction },
            );

          return notGrantedPermissionFlagUniversalIdentifiers.length === 0
            ? flatLogicFunction
            : undefined;
        }),
    );

    return grantedLogicFunctions.filter(isDefined);
  }

  private async findRequiredPermissionFlagUniversalIdentifiersNotGranted({
    authContext,
    flatLogicFunction,
  }: {
    authContext: WorkspaceAuthContext;
    flatLogicFunction: CheckedFlatLogicFunction;
  }): Promise<string[]> {
    return this.settingPermissionsService.findPermissionFlagUniversalIdentifiersNotGranted(
      {
        authContext,
        applicationId: flatLogicFunction.applicationId,
        permissionFlagUniversalIdentifiers:
          flatLogicFunction.requiredPermissionFlagUniversalIdentifiers,
      },
    );
  }
}
