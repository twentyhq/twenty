/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { aiRunScopeSchema } from 'twenty-shared/ai';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import {
  PermissionsException,
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';
import { isApiKeyExemptFromChannelVisibility } from 'src/engine/permissions/internal/channel-visibility/utils/is-api-key-exempt-from-channel-visibility.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type PermissionsAuthContext } from 'src/engine/permissions/principal/types/permissions-auth-context.type';
import { type BaseAccessRolePrincipal } from 'src/engine/permissions/internal/principal-base-access-role/types/principal-base-access-role.type';
import { findPrincipalBaseAccessFlatRole } from 'src/engine/permissions/principal-base-access-role/utils/find-principal-base-access-flat-role.util';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { buildRolePermissionsPrincipals } from 'src/engine/permissions/internal/principal/utils/build-role-permissions-principals.util';
import { canAuthContextHoldRoles } from 'src/engine/permissions/internal/principal/utils/can-auth-context-hold-roles.util';
import { findUserWorkspaceRoleIdsOrThrow } from 'src/engine/permissions/internal/principal/utils/find-user-workspace-role-ids-or-throw.util';
import { resolvePermissionsPrincipalsWithRoles } from 'src/engine/permissions/internal/principal/utils/resolve-permissions-principals-with-roles.util';
import { type CallerRoleAccesses } from 'src/engine/permissions/role/types/caller-role-accesses.type';
import { getPrincipalsRoleAccesses } from 'src/engine/permissions/role/utils/get-principals-role-accesses.util';
import { getAuthContextLimits } from 'src/engine/core-modules/auth/utils/get-auth-context-limits.util';
import { type RuntimeLimitingRole } from 'src/engine/permissions/principal/types/runtime-limiting-role.type';
import { resolveRuntimeLimitingRole } from 'src/engine/permissions/role/utils/resolve-runtime-limiting-role.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { ApplicationGrantRoleLookupService } from 'src/engine/core-modules/application/application-grant-role-lookup/services/application-grant-role-lookup.service';

@Injectable()
export class PrincipalPermissionsReadService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly applicationGrantRoleLookupService: ApplicationGrantRoleLookupService,
  ) {}

  async resolvePermissionsPrincipalsOrThrow({
    authContext,
  }: {
    authContext: PermissionsAuthContext;
  }): Promise<PermissionsPrincipalsWithRolesContext> {
    const principals = await this.resolvePermissionsPrincipals({ authContext });

    if (!isDefined(principals)) {
      throw new PermissionsException(
        PermissionsExceptionMessage.PERMISSION_DENIED,
        PermissionsExceptionCode.PERMISSION_DENIED,
      );
    }

    return principals;
  }

  async resolveUserWorkspacePermissionsPrincipalsOrThrow({
    workspaceId,
    userWorkspaceId,
  }: {
    workspaceId: string;
    userWorkspaceId: string;
  }): Promise<PermissionsPrincipalsWithRolesContext> {
    const { userWorkspaceRoleMap } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'userWorkspaceRoleMap',
      ]);

    return buildRolePermissionsPrincipals({
      workspaceId,
      roleIds: findUserWorkspaceRoleIdsOrThrow({
        userWorkspaceId,
        userWorkspaceRoleMap,
      }),
    });
  }

  async resolveCallerRoleAccesses({
    authContext,
  }: {
    authContext: PermissionsAuthContext;
  }): Promise<CallerRoleAccesses> {
    if (authContext.type === 'system') {
      return { type: 'system' };
    }

    const { rolesAccess } = await this.workspaceCacheService.getOrRecompute(
      authContext.workspace.id,
      ['rolesAccess'],
    );

    return getPrincipalsRoleAccesses({
      principals: await this.resolvePermissionsPrincipals({ authContext }),
      rolesAccess,
    });
  }

  async resolveUserWorkspaceCallerRoleAccesses({
    workspaceId,
    userWorkspaceId,
  }: {
    workspaceId: string;
    userWorkspaceId: string;
  }): Promise<CallerRoleAccesses> {
    const { rolesAccess } = await this.workspaceCacheService.getOrRecompute(
      workspaceId,
      ['rolesAccess'],
    );

    return getPrincipalsRoleAccesses({
      principals: await this.resolveUserWorkspacePermissionsPrincipalsOrThrow({
        workspaceId,
        userWorkspaceId,
      }),
      rolesAccess,
    });
  }

  async resolvePermissionsPrincipals({
    authContext,
  }: {
    authContext: PermissionsAuthContext;
  }): Promise<PermissionsPrincipalsWithRolesContext | undefined> {
    if (!canAuthContextHoldRoles(authContext)) {
      return undefined;
    }

    const workspaceId = authContext.workspace.id;
    const {
      userWorkspaceRoleMap,
      apiKeyRoleMap,
      flatRoleTargetByAgentIdMaps,
      flatRoleTargetByApplicationIdMaps,
      flatApplicationMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'userWorkspaceRoleMap',
      'apiKeyRoleMap',
      'flatRoleTargetByAgentIdMaps',
      'flatRoleTargetByApplicationIdMaps',
      'flatApplicationMaps',
    ]);
    const workspaceCustomApplicationId =
      await this.applicationGrantRoleLookupService.findWorkspaceCustomApplicationIdOrThrow(
        workspaceId,
      );

    return resolvePermissionsPrincipalsWithRoles({
      authContext,
      runtimeLimitingRoles: await this.resolveRuntimeLimitingRoles(authContext),
      roleMaps: {
        userWorkspaceRoleMap,
        apiKeyRoleMap,
        flatRoleTargetByAgentIdMaps,
        flatRoleTargetByApplicationIdMaps,
        workspaceCustomApplicationId,
        flatApplicationMaps,
        flatWorkspaceMemberMaps:
          await this.findFlatWorkspaceMemberMaps(authContext),
        flatRoleTargetMaps: await this.findFlatRoleTargetMaps(authContext),
        // TODO(@charlesBochet): remove the API key channel visibility exemption after 2026-11-30
        apiKeysBaseAccessRoleId: await this.findApiKeysBaseAccessRoleId({
          authContext,
          workspaceCustomApplicationId,
        }),
        applicationBaseAccessRoleId: await this.findApplicationBaseAccessRoleId(
          {
            authContext,
            workspaceCustomApplicationId,
          },
        ),
      },
    });
  }

  private async resolveRuntimeLimitingRoles(
    authContext: PermissionsAuthContext,
  ): Promise<RuntimeLimitingRole[]> {
    const scopeLimits = getAuthContextLimits(authContext).filter(
      (limit) => limit.type === 'scope',
    );

    if (!isNonEmptyArray(scopeLimits)) {
      return [];
    }

    const { flatObjectMetadataMaps, flatFieldMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(
        authContext.workspace.id,
        ['flatObjectMetadataMaps', 'flatFieldMetadataMaps'],
      );

    return scopeLimits.map(({ scope }) =>
      resolveRuntimeLimitingRole({
        // runs and tokens stored before recordsPermissions still hold the legacy scope shape
        scope: aiRunScopeSchema.parse(scope),
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
      }),
    );
  }

  private async findFlatWorkspaceMemberMaps(
    authContext: PermissionsAuthContext,
  ) {
    if (authContext.type !== 'user') {
      return undefined;
    }

    const { flatWorkspaceMemberMaps } =
      await this.workspaceCacheService.getOrRecompute(
        authContext.workspace.id,
        ['flatWorkspaceMemberMaps'],
      );

    return flatWorkspaceMemberMaps;
  }

  private async findApiKeysBaseAccessRoleId({
    authContext,
    workspaceCustomApplicationId,
  }: {
    authContext: PermissionsAuthContext;
    workspaceCustomApplicationId: string;
  }): Promise<string | undefined> {
    if (authContext.type !== 'apiKey') {
      return undefined;
    }

    const { featureFlagsMap, flatRoleMaps, apiKeyRoleMap } =
      await this.workspaceCacheService.getOrRecompute(
        authContext.workspace.id,
        ['featureFlagsMap', 'flatRoleMaps', 'apiKeyRoleMap'],
      );

    if (!isApiKeyExemptFromChannelVisibility(featureFlagsMap)) {
      return undefined;
    }

    const apiKeyRoleId = apiKeyRoleMap[authContext.apiKey.id];
    const apiKeyFlatRole = isDefined(apiKeyRoleId)
      ? findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: apiKeyRoleId,
          flatEntityMaps: flatRoleMaps,
        })
      : undefined;

    if (
      !apiKeyFlatRole?.canBeAssignedToUsers ||
      !apiKeyFlatRole.canReadAllObjectRecords
    ) {
      return undefined;
    }

    return this.findPrincipalBaseAccessRoleId({
      workspaceId: authContext.workspace.id,
      workspaceCustomApplicationId,
      principal: { type: 'apiKeys' },
    });
  }

  private async findApplicationBaseAccessRoleId({
    authContext,
    workspaceCustomApplicationId,
  }: {
    authContext: PermissionsAuthContext;
    workspaceCustomApplicationId: string;
  }): Promise<string | undefined> {
    if (authContext.type !== 'application' || isDefined(authContext.agentId)) {
      return undefined;
    }

    return this.findPrincipalBaseAccessRoleId({
      workspaceId: authContext.workspace.id,
      workspaceCustomApplicationId,
      principal: {
        type: 'application',
        applicationId: authContext.application.id,
      },
    });
  }

  private async findPrincipalBaseAccessRoleId({
    workspaceId,
    workspaceCustomApplicationId,
    principal,
  }: {
    workspaceId: string;
    workspaceCustomApplicationId: string;
    principal: BaseAccessRolePrincipal;
  }): Promise<string | undefined> {
    const { flatRoleMaps } = await this.workspaceCacheService.getOrRecompute(
      workspaceId,
      ['flatRoleMaps'],
    );

    return findPrincipalBaseAccessFlatRole({
      flatRoleMaps,
      principal,
      workspaceCustomApplicationId,
    })?.id;
  }

  private async findFlatRoleTargetMaps(authContext: PermissionsAuthContext) {
    if (authContext.type !== 'webhook') {
      return undefined;
    }

    const { flatRoleTargetMaps } =
      await this.workspaceCacheService.getOrRecompute(
        authContext.workspace.id,
        ['flatRoleTargetMaps'],
      );

    return flatRoleTargetMaps;
  }
}
