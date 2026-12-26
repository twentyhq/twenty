/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';
import { type FindOptionsWhere, In, Not } from 'typeorm';

import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { RowLevelPermissionPredicateGroupEntity } from 'src/engine/metadata-modules/row-level-permission-predicate/entities/row-level-permission-predicate-group.entity';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { isPrincipalBaseAccessRole } from 'src/engine/permissions/principal-base-access-role/utils/is-principal-base-access-role.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class RowLevelPermissionPredicateGroupService {
  constructor(
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    @InjectWorkspaceScopedRepository(RowLevelPermissionPredicateGroupEntity)
    private readonly rowLevelPermissionPredicateGroupRepository: WorkspaceScopedRepository<RowLevelPermissionPredicateGroupEntity>,
  ) {}

  public async deleteRowLevelPermissionPredicateGroupsOutsidePrincipalBaseAccessRoles({
    workspaceId,
    keptPredicateGroupIds,
  }: {
    workspaceId: string;
    keptPredicateGroupIds: string[];
  }) {
    const { flatRoleMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatRoleMaps'],
        },
      );

    const principalBaseAccessRoleIds = Object.values(
      flatRoleMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .filter(isPrincipalBaseAccessRole)
      .map(({ id }) => id);

    const criteria: FindOptionsWhere<RowLevelPermissionPredicateGroupEntity> = {
      ...(principalBaseAccessRoleIds.length > 0 && {
        roleId: Not(In(principalBaseAccessRoleIds)),
      }),
      ...(keptPredicateGroupIds.length > 0 && {
        id: Not(In(keptPredicateGroupIds)),
      }),
    };

    // Checking first keeps the common no-op a read and lets cleanup retry on every pass after a failed attempt
    const hasPredicateGroups =
      (await this.rowLevelPermissionPredicateGroupRepository.count(
        workspaceId,
        { where: criteria },
      )) > 0;

    if (!hasPredicateGroups) {
      return;
    }

    await this.rowLevelPermissionPredicateGroupRepository.delete(
      workspaceId,
      criteria,
    );

    await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
      'rolesPermissions',
      'flatRowLevelPermissionPredicateMaps',
      'flatRowLevelPermissionPredicateGroupMaps',
      'flatFieldPermissionMaps',
    ]);
  }
}
