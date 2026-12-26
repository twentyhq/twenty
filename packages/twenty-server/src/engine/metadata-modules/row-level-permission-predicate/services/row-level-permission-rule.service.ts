/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import groupBy from 'lodash.groupby';
import { getObjectPermissionUniversalIdentifier } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { In } from 'typeorm';

import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { ObjectPermissionEntity } from 'src/engine/metadata-modules/object-permission/object-permission.entity';
import { RowLevelPermissionRuleEntity } from 'src/engine/metadata-modules/row-level-permission-predicate/entities/row-level-permission-rule.entity';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { isPrincipalBaseAccessRole } from 'src/engine/permissions/principal-base-access-role/utils/is-principal-base-access-role.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class RowLevelPermissionRuleService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    @InjectWorkspaceScopedRepository(RowLevelPermissionRuleEntity)
    private readonly rowLevelPermissionRuleRepository: WorkspaceScopedRepository<RowLevelPermissionRuleEntity>,
    @InjectWorkspaceScopedRepository(ObjectPermissionEntity)
    private readonly objectPermissionRepository: WorkspaceScopedRepository<ObjectPermissionEntity>,
  ) {}

  async replaceRulesWithObjectPermissions({
    workspaceId,
    keptRuleIds,
  }: {
    workspaceId: string;
    keptRuleIds: string[];
  }): Promise<void> {
    const {
      flatRoleMaps,
      flatObjectMetadataMaps,
      flatObjectPermissionMaps,
      flatRowLevelPermissionRuleMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatRoleMaps',
      'flatObjectMetadataMaps',
      'flatObjectPermissionMaps',
      'flatRowLevelPermissionRuleMaps',
    ]);

    const replacedRules = Object.values(
      flatRowLevelPermissionRuleMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .filter(({ id }) => !keptRuleIds.includes(id))
      .map((rule) => ({
        ...rule,
        role: findFlatEntityByUniversalIdentifierOrThrow({
          universalIdentifier: rule.roleUniversalIdentifier,
          flatEntityMaps: flatRoleMaps,
        }),
        objectMetadata: findFlatEntityByUniversalIdentifierOrThrow({
          universalIdentifier: rule.objectMetadataUniversalIdentifier,
          flatEntityMaps: flatObjectMetadataMaps,
        }),
      }))
      .filter(({ role }) => !isPrincipalBaseAccessRole(role));

    if (replacedRules.length === 0) {
      return;
    }

    const objectPermissions = Object.values(
      flatObjectPermissionMaps.byUniversalIdentifier,
    ).filter(isDefined);

    // Messages, events and chats are system objects closed on purpose: their rules go without opening them
    const rulesByRoleAndObject = groupBy(
      replacedRules.filter(({ objectMetadata }) => !objectMetadata.isSystem),
      ({ roleId, objectMetadataId }) => `${roleId}:${objectMetadataId}`,
    );

    const openedObjectPermissions = Object.values(rulesByRoleAndObject).map(
      (rules) => {
        const [{ role, objectMetadata }] = rules;
        const objectPermission = objectPermissions.find(
          ({ roleId, objectMetadataId }) =>
            roleId === role.id && objectMetadataId === objectMetadata.id,
        );
        const isGrantedByARule = (
          operation:
            | 'canReadRecords'
            | 'canCreateRecords'
            | 'canUpdateRecords'
            | 'canSoftDeleteRecords'
            | 'canDestroyRecords',
        ) => rules.some((rule) => rule[operation]) || undefined;

        return {
          roleId: role.id,
          objectMetadataId: objectMetadata.id,
          applicationId: objectPermission?.applicationId ?? role.applicationId,
          universalIdentifier:
            objectPermission?.universalIdentifier ??
            getObjectPermissionUniversalIdentifier({
              applicationUniversalIdentifier:
                role.applicationUniversalIdentifier,
              roleUniversalIdentifier: role.universalIdentifier,
              objectUniversalIdentifier: objectMetadata.universalIdentifier,
            }),
          canReadObjectRecords:
            isGrantedByARule('canReadRecords') ??
            objectPermission?.canReadObjectRecords,
          canCreateObjectRecords:
            isGrantedByARule('canCreateRecords') ??
            objectPermission?.canCreateObjectRecords,
          canUpdateObjectRecords:
            isGrantedByARule('canUpdateRecords') ??
            objectPermission?.canUpdateObjectRecords,
          canSoftDeleteObjectRecords:
            isGrantedByARule('canSoftDeleteRecords') ??
            objectPermission?.canSoftDeleteObjectRecords,
          canDestroyObjectRecords:
            isGrantedByARule('canDestroyRecords') ??
            objectPermission?.canDestroyObjectRecords,
        };
      },
    );

    await this.objectPermissionRepository.upsert(
      workspaceId,
      openedObjectPermissions,
      ['objectMetadataId', 'roleId'],
    );

    // Last, so a pass that fails before it is retried. Conditions and field restrictions cascade
    await this.rowLevelPermissionRuleRepository.delete(workspaceId, {
      id: In(replacedRules.map(({ id }) => id)),
    });

    await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
      'rolesPermissions',
      'flatRoleMaps',
      'flatObjectMetadataMaps',
      'flatFieldMetadataMaps',
      'flatObjectPermissionMaps',
      'flatFieldPermissionMaps',
      'flatRowLevelPermissionRuleMaps',
      'flatRowLevelPermissionPredicateMaps',
      'flatRowLevelPermissionPredicateGroupMaps',
    ]);
  }
}
