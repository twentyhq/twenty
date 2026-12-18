import { Injectable } from '@nestjs/common';

import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { isSystemAuthContext } from 'src/engine/core-modules/auth/guards/is-system-auth-context.guard';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { findActiveFlatApplicationById } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-id.util';
import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { isApplicationAuthorizedToFlatRole } from 'src/engine/metadata-modules/flat-role/utils/is-application-authorized-to-flat-role.util';
import { isApplicationAuthorizedByGrants } from 'src/engine/permissions/role/utils/is-application-authorized-by-grants.util';
import { getAuthContextToCheckForApplication } from 'src/engine/permissions/application-access/utils/get-auth-context-to-check-for-application.util';
import { getPermissionsPrincipalsLimitingRoleIds } from 'src/engine/permissions/principal/utils/get-permissions-principals-limiting-role-ids.util';
import { PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class ApplicationAccessService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly coreEntityCacheService: CoreEntityCacheService,
    private readonly principalPermissionsReadService: PrincipalPermissionsReadService,
  ) {}

  async isApplicationAuthorized(args: {
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
    applicationId: string;
  }): Promise<boolean> {
    const unauthorizedApplicationIds =
      await this.findUnauthorizedApplicationIds({
        ...args,
        applicationIds: [args.applicationId],
      });

    return unauthorizedApplicationIds.size === 0;
  }

  // The workspace custom application is open to every role, though an AI run scope still narrows it; a caller without an auth context reaches only that one
  async findUnauthorizedApplicationIds({
    workspaceId,
    authContext,
    applicationIds,
  }: {
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
    applicationIds: string[];
  }): Promise<Set<string>> {
    if (isDefined(authContext) && isSystemAuthContext(authContext)) {
      return new Set();
    }

    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
      ]);
    const workspace = await this.coreEntityCacheService.get(
      'workspaceEntity',
      workspaceId,
    );

    const unauthorizedApplicationIds = await Promise.all(
      [...new Set(applicationIds)].map(async (applicationId) => {
        const application = findActiveFlatApplicationById(
          flatApplicationMaps,
          applicationId,
        );

        if (
          application?.universalIdentifier ===
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER
        ) {
          return undefined;
        }

        const isAuthorized = await this.isApplicationAuthorizedToCaller({
          workspaceId,
          authContext,
          applicationId,
          applicationUniversalIdentifier: application?.universalIdentifier,
          isOpenToEveryRole:
            applicationId === workspace?.workspaceCustomApplicationId,
        });

        return isAuthorized ? undefined : applicationId;
      }),
    );

    return new Set(unauthorizedApplicationIds.filter(isDefined));
  }

  // What the workspace's screens hide from a member: installed applications none of their roles authorize
  async findUnauthorizedApplicationIdsForUserWorkspace({
    workspaceId,
    userWorkspaceId,
  }: {
    workspaceId: string;
    userWorkspaceId: string;
  }): Promise<string[]> {
    const {
      flatApplicationMaps,
      userWorkspaceRoleMap,
      flatRoleMaps,
      flatRoleApplicationMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatApplicationMaps',
      'userWorkspaceRoleMap',
      'flatRoleMaps',
      'flatRoleApplicationMaps',
    ]);
    const workspace = await this.coreEntityCacheService.get(
      'workspaceEntity',
      workspaceId,
    );
    const flatRoles = (userWorkspaceRoleMap[userWorkspaceId] ?? [])
      .map((roleId) =>
        findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: roleId,
          flatEntityMaps: flatRoleMaps,
        }),
      )
      .filter(isDefined);

    return Object.values(flatApplicationMaps.byId)
      .filter(isDefined)
      .filter(
        (application) =>
          !isDefined(application.deletedAt) &&
          application.id !== workspace?.workspaceCustomApplicationId &&
          application.universalIdentifier !==
            TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER &&
          !flatRoles.some((flatRole) =>
            isApplicationAuthorizedToFlatRole({
              flatRole,
              applicationUniversalIdentifier: application.universalIdentifier,
              flatRoleApplicationMaps,
            }),
          ),
      )
      .map(({ id }) => id);
  }

  private async isApplicationAuthorizedToCaller({
    workspaceId,
    authContext,
    applicationId,
    applicationUniversalIdentifier,
    isOpenToEveryRole,
  }: {
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
    applicationId: string;
    applicationUniversalIdentifier: string | undefined;
    isOpenToEveryRole: boolean;
  }): Promise<boolean> {
    if (!isDefined(applicationUniversalIdentifier)) {
      return false;
    }

    if (!isDefined(authContext)) {
      return isOpenToEveryRole;
    }

    const authContextToCheck = getAuthContextToCheckForApplication({
      authContext,
      applicationId,
    });

    if (!isDefined(authContextToCheck)) {
      return true;
    }

    const principals =
      await this.principalPermissionsReadService.resolvePermissionsPrincipals({
        authContext: authContextToCheck,
      });

    if (!isDefined(principals)) {
      return false;
    }

    const { runtimeLimitingRole } = principals;

    const isAuthorizedToRuntimeLimitingRole =
      !isDefined(runtimeLimitingRole) ||
      isApplicationAuthorizedByGrants({
        applicationGrants: runtimeLimitingRole.applicationGrants,
        applicationUniversalIdentifier,
      });

    if (!isAuthorizedToRuntimeLimitingRole || isOpenToEveryRole) {
      return isAuthorizedToRuntimeLimitingRole;
    }

    const { flatRoleMaps, flatRoleApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatRoleMaps',
        'flatRoleApplicationMaps',
      ]);

    // Like the ORM, a role missing from the cache grants nothing
    const isAuthorizedToRole = (roleId: string) => {
      const flatRole = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: roleId,
        flatEntityMaps: flatRoleMaps,
      });

      return (
        isDefined(flatRole) &&
        isApplicationAuthorizedToFlatRole({
          flatRole,
          applicationUniversalIdentifier,
          flatRoleApplicationMaps,
        })
      );
    };

    return (
      principals.mainPrincipal.roleIds.some(isAuthorizedToRole) &&
      getPermissionsPrincipalsLimitingRoleIds(principals).every(
        isAuthorizedToRole,
      )
    );
  }
}
