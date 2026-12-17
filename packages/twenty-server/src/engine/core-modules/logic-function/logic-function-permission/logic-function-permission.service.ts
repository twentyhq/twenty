import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { getAuthContextToCheckRequiredPermissionFlags } from 'src/engine/core-modules/logic-function/logic-function-permission/utils/get-auth-context-to-check-required-permission-flags.util';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class LogicFunctionPermissionService {
  constructor(
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  // an undefined auth context holds no flag
  async findRequiredPermissionFlagLabelsNotGranted({
    workspaceId,
    authContext,
    flatLogicFunction,
  }: {
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
    flatLogicFunction: Pick<
      FlatLogicFunction,
      'applicationId' | 'requiredPermissionFlagUniversalIdentifiers'
    >;
  }): Promise<string[]> {
    const requiredPermissionFlagUniversalIdentifiers =
      flatLogicFunction.requiredPermissionFlagUniversalIdentifiers ?? [];

    if (requiredPermissionFlagUniversalIdentifiers.length === 0) {
      return [];
    }

    const authContextToCheck = isDefined(authContext)
      ? getAuthContextToCheckRequiredPermissionFlags({
          authContext,
          applicationId: flatLogicFunction.applicationId,
        })
      : undefined;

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
