import { Injectable } from '@nestjs/common';

import { type RoleAccess } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import {
  FlatEntityMapsException,
  FlatEntityMapsExceptionCode,
} from 'src/engine/metadata-modules/flat-entity/exceptions/flat-entity-maps.exception';
import { WorkspaceCacheProvider } from 'src/engine/workspace-cache/interfaces/workspace-cache-provider.service';

import { ROLES_ACCESS_ROWS_REQUIREMENT } from 'src/engine/metadata-modules/role/constants/roles-access-rows-requirement.constant';
import { getRolePermissionFlagUniversalIdentifiers } from 'src/engine/metadata-modules/role/utils/get-role-permission-flag-universal-identifiers.util';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';
import { createIdToUniversalIdentifierMap } from 'src/engine/workspace-cache/utils/create-id-to-universal-identifier-map.util';

@Injectable()
@WorkspaceCache('rolesAccess', { packingPonderation: 1 })
export class WorkspaceRolesAccessCacheService extends WorkspaceCacheProvider<
  Record<string, RoleAccess>
> {
  override readonly rowsRequirement = ROLES_ACCESS_ROWS_REQUIREMENT;

  computeForCache({
    rows: {
      role: roles,
      rolePermissionFlag: rolePermissionFlags,
      permissionFlag: permissionFlags,
      roleApplication: roleApplications,
      application: applications,
    },
  }: WorkspaceCacheProviderContext<
    typeof ROLES_ACCESS_ROWS_REQUIREMENT
  >): Record<string, RoleAccess> {
    const permissionFlagById = new Map(
      permissionFlags.map((permissionFlag) => [
        permissionFlag.id,
        permissionFlag,
      ]),
    );
    const applicationUniversalIdentifierById =
      createIdToUniversalIdentifierMap(applications);

    return Object.fromEntries(
      roles.map((role) => [
        role.id,
        {
          source: 'role',
          canUpdateAllSettings: role.canUpdateAllSettings,
          canAccessAllTools: role.canAccessAllTools,
          canAccessAllApplications: role.canAccessAllApplications,
          permissionFlagUniversalIdentifiers:
            getRolePermissionFlagUniversalIdentifiers({
              rolePermissionFlags:
                rolePermissionFlags.byRoleId.get(role.id) ?? [],
              permissionFlagById,
            }),
          applicationAccessByUniversalIdentifier: Object.fromEntries(
            (roleApplications.byRoleId.get(role.id) ?? []).map(
              ({
                id,
                authorizedApplicationId,
                canAccessApplication,
                canAccessAllPermissionFlags,
              }) => [
                this.findApplicationUniversalIdentifierOrThrow({
                  applicationUniversalIdentifierById,
                  applicationId: authorizedApplicationId,
                  roleApplicationId: id,
                }),
                { canAccessApplication, canAccessAllPermissionFlags },
              ],
            ),
          ),
        } satisfies RoleAccess,
      ]),
    );
  }

  private findApplicationUniversalIdentifierOrThrow({
    applicationUniversalIdentifierById,
    applicationId,
    roleApplicationId,
  }: {
    applicationUniversalIdentifierById: Map<string, string>;
    applicationId: string;
    roleApplicationId: string;
  }): string {
    const applicationUniversalIdentifier =
      applicationUniversalIdentifierById.get(applicationId);

    if (!isDefined(applicationUniversalIdentifier)) {
      throw new FlatEntityMapsException(
        `Application with id ${applicationId} not found for roleApplication ${roleApplicationId}`,
        FlatEntityMapsExceptionCode.ENTITY_NOT_FOUND,
      );
    }

    return applicationUniversalIdentifier;
  }
}
