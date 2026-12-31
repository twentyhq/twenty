import { Injectable } from '@nestjs/common';

import isEqual from 'lodash.isequal';
import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { ApplicationGrantRoleLookupService } from 'src/engine/core-modules/application/application-grant-role-lookup/services/application-grant-role-lookup.service';
import { isOAuthOnlyApplication } from 'src/engine/core-modules/application/utils/is-oauth-only-application.util';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type RunIdentity } from 'src/engine/core-modules/run-identity/types/run-identity.schema';
import { buildAuthorRunIdentity } from 'src/engine/core-modules/run-identity/utils/build-author-run-identity.util';
import { isFullAccessFlatRole } from 'src/engine/core-modules/run-identity/utils/is-full-access-flat-role.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class RunIdentityHolderService {
  constructor(
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly applicationGrantRoleLookupService: ApplicationGrantRoleLookupService,
  ) {}

  async findIdentityHeldByCaller({
    workspaceId,
    identity,
    authContext,
  }: {
    workspaceId: string;
    identity: RunIdentity | null;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<RunIdentity | null> {
    if (!isDefined(identity)) {
      return null;
    }

    if (identity.authority.type === 'workflow') {
      return (await this.settingPermissionsService.hasPermissionFlag({
        authContext,
        permissionFlag: PermissionFlagType.ROLES,
      }))
        ? identity
        : null;
    }

    const callerIdentity = buildAuthorRunIdentity(authContext);

    if (
      !isDefined(callerIdentity) ||
      !isEqual(callerIdentity.authority, identity.authority)
    ) {
      return null;
    }

    const missingLimits = callerIdentity.limits.filter(
      (callerLimit) =>
        !identity.limits.some((limit) => isEqual(limit, callerLimit)),
    );

    for (const limit of missingLimits) {
      if (
        limit.type !== 'application' ||
        !(await this.isOAuthClientWithFullAccess({
          workspaceId,
          applicationId: limit.applicationId,
        }))
      ) {
        return null;
      }
    }

    // Takes nothing away now, but an admin who limits the client later also limits what it published
    return { ...identity, limits: [...identity.limits, ...missingLimits] };
  }

  private async isOAuthClientWithFullAccess({
    workspaceId,
    applicationId,
  }: {
    workspaceId: string;
    applicationId: string;
  }): Promise<boolean> {
    const { flatApplicationMaps, flatRoleMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
        'flatRoleMaps',
      ]);
    const flatApplication = flatApplicationMaps.byId[applicationId];

    if (
      !isDefined(flatApplication) ||
      !isOAuthOnlyApplication(flatApplication) ||
      isDefined(flatApplication.requestedRoleId)
    ) {
      return false;
    }

    const roleId = await this.applicationGrantRoleLookupService.findGrantRoleId(
      { workspaceId, flatApplication },
    );
    const flatRole = isDefined(roleId)
      ? findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: roleId,
          flatEntityMaps: flatRoleMaps,
        })
      : undefined;

    return isDefined(flatRole) && isFullAccessFlatRole(flatRole);
  }
}
