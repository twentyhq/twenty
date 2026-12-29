/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import groupBy from 'lodash.groupby';
import { getObjectPermissionUniversalIdentifier } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { type FlatRowLevelPermissionRule } from 'src/engine/metadata-modules/row-level-permission-predicate/types/flat-row-level-permission-rule.type';
import { isPrincipalBaseAccessRole } from 'src/engine/permissions/principal-base-access-role/utils/is-principal-base-access-role.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';
import { type UniversalFlatObjectPermission } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-object-permission.type';

type RecordsOperation = Extract<
  keyof FlatRowLevelPermissionRule,
  `can${string}Records`
>;

const getRoleAndObjectKey = ({
  roleUniversalIdentifier,
  objectMetadataUniversalIdentifier,
}: Pick<
  FlatRowLevelPermissionRule,
  'roleUniversalIdentifier' | 'objectMetadataUniversalIdentifier'
>) => `${roleUniversalIdentifier}:${objectMetadataUniversalIdentifier}`;

@Injectable()
export class RowLevelPermissionRuleService {
  constructor(
    private readonly applicationService: ApplicationService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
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
      flatFieldPermissionMaps,
      flatRowLevelPermissionRuleMaps,
      flatRowLevelPermissionPredicateGroupMaps,
      flatRowLevelPermissionPredicateMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatRoleMaps',
      'flatObjectMetadataMaps',
      'flatObjectPermissionMaps',
      'flatFieldPermissionMaps',
      'flatRowLevelPermissionRuleMaps',
      'flatRowLevelPermissionPredicateGroupMaps',
      'flatRowLevelPermissionPredicateMaps',
    ]);

    const findRoleOrThrow = ({
      roleUniversalIdentifier,
    }: Pick<FlatRowLevelPermissionRule, 'roleUniversalIdentifier'>) =>
      findFlatEntityByUniversalIdentifierOrThrow({
        universalIdentifier: roleUniversalIdentifier,
        flatEntityMaps: flatRoleMaps,
      });

    const replacedRules = Object.values(
      flatRowLevelPermissionRuleMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .filter(({ id }) => !keptRuleIds.includes(id))
      .filter((rule) => !isPrincipalBaseAccessRole(findRoleOrThrow(rule)));

    if (replacedRules.length === 0) {
      return;
    }

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );
    const now = new Date().toISOString();

    // Messages, events and chats are system objects closed on purpose: their rules go without opening them
    const rulesByRoleAndObject = groupBy(
      replacedRules.filter(
        ({ objectMetadataUniversalIdentifier }) =>
          !findFlatEntityByUniversalIdentifierOrThrow({
            universalIdentifier: objectMetadataUniversalIdentifier,
            flatEntityMaps: flatObjectMetadataMaps,
          }).isSystem,
      ),
      (rule) => getRoleAndObjectKey(rule),
    );
    const objectPermissionByRoleAndObject = new Map(
      Object.values(flatObjectPermissionMaps.byUniversalIdentifier)
        .filter(isDefined)
        .map((objectPermission) => [
          getRoleAndObjectKey(objectPermission),
          objectPermission,
        ]),
    );

    const openedObjectPermissions: UniversalFlatObjectPermission[] =
      Object.entries(rulesByRoleAndObject).map(([key, rules]) => {
        const [{ roleUniversalIdentifier, objectMetadataUniversalIdentifier }] =
          rules;
        const role = findRoleOrThrow(rules[0]);
        const objectPermission = objectPermissionByRoleAndObject.get(key);
        const isGrantedByARule = (operation: RecordsOperation) =>
          rules.some((rule) => rule[operation]) || undefined;
        const canReadObjectRecords =
          isGrantedByARule('canReadRecords') ??
          objectPermission?.canReadObjectRecords;
        // Writing without reading is refused, so a later save of the role would fail
        const isWriteGrantedByARule = (operation: RecordsOperation) =>
          (canReadObjectRecords ?? role.canReadAllObjectRecords)
            ? isGrantedByARule(operation)
            : undefined;

        return {
          universalIdentifier:
            objectPermission?.universalIdentifier ??
            getObjectPermissionUniversalIdentifier({
              applicationUniversalIdentifier:
                workspaceCustomFlatApplication.universalIdentifier,
              roleUniversalIdentifier,
              objectUniversalIdentifier: objectMetadataUniversalIdentifier,
            }),
          applicationUniversalIdentifier:
            objectPermission?.applicationUniversalIdentifier ??
            workspaceCustomFlatApplication.universalIdentifier,
          roleUniversalIdentifier,
          objectMetadataUniversalIdentifier,
          canReadObjectRecords,
          canCreateObjectRecords:
            isWriteGrantedByARule('canCreateRecords') ??
            objectPermission?.canCreateObjectRecords,
          canUpdateObjectRecords:
            isWriteGrantedByARule('canUpdateRecords') ??
            objectPermission?.canUpdateObjectRecords,
          canSoftDeleteObjectRecords:
            isWriteGrantedByARule('canSoftDeleteRecords') ??
            objectPermission?.canSoftDeleteObjectRecords,
          canDestroyObjectRecords:
            isWriteGrantedByARule('canDestroyRecords') ??
            objectPermission?.canDestroyObjectRecords,
          createdAt: objectPermission?.createdAt ?? now,
          updatedAt: now,
        };
      });

    const isExistingObjectPermission = ({
      universalIdentifier,
    }: UniversalFlatObjectPermission) =>
      isDefined(
        flatObjectPermissionMaps.byUniversalIdentifier[universalIdentifier],
      );

    const replacedRuleUniversalIdentifiers = new Set(
      replacedRules.map(({ universalIdentifier }) => universalIdentifier),
    );
    // The database cascades these too, but declaring them keeps their caches in step
    const deleteChildrenOfReplacedRules = <
      TFlatEntity extends {
        rowLevelPermissionRuleUniversalIdentifier: string | null;
      },
    >({
      byUniversalIdentifier,
    }: {
      byUniversalIdentifier: Partial<Record<string, TFlatEntity>>;
    }) => ({
      flatEntityToCreate: [],
      flatEntityToUpdate: [],
      flatEntityToDelete: Object.values(byUniversalIdentifier)
        .filter(isDefined)
        .filter(
          ({ rowLevelPermissionRuleUniversalIdentifier }) =>
            isDefined(rowLevelPermissionRuleUniversalIdentifier) &&
            replacedRuleUniversalIdentifiers.has(
              rowLevelPermissionRuleUniversalIdentifier,
            ),
        ),
    });

    const result =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          workspaceId,
          isSystemBuild: true,
          applicationUniversalIdentifier:
            workspaceCustomFlatApplication.universalIdentifier,
          allFlatEntityOperationByMetadataName: {
            objectPermission: {
              flatEntityToCreate: openedObjectPermissions.filter(
                (objectPermission) =>
                  !isExistingObjectPermission(objectPermission),
              ),
              flatEntityToUpdate: openedObjectPermissions.filter(
                isExistingObjectPermission,
              ),
              flatEntityToDelete: [],
            },
            rowLevelPermissionRule: {
              flatEntityToCreate: [],
              flatEntityToUpdate: [],
              flatEntityToDelete: replacedRules,
            },
            rowLevelPermissionPredicateGroup: deleteChildrenOfReplacedRules(
              flatRowLevelPermissionPredicateGroupMaps,
            ),
            rowLevelPermissionPredicate: deleteChildrenOfReplacedRules(
              flatRowLevelPermissionPredicateMaps,
            ),
            fieldPermission: deleteChildrenOfReplacedRules(
              flatFieldPermissionMaps,
            ),
          },
        },
      );

    if (result.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        result,
        `Failed to replace row level permission rules with object permissions for workspace ${workspaceId}`,
      );
    }
  }
}
