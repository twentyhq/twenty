import {
  nestRowLevelPermissionRuleManifests,
  type RoleManifest,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { fromFlatObjectPermissionToObjectRecordsPermissionsManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-object-permission-to-object-records-permissions-manifest.util';
import { fromFlatRoleToLegacyCompliantRoleManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-role-to-legacy-compliant-role-manifest.util';
import { fromFlatRowLevelPermissionRuleToRowLevelPermissionRuleManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-row-level-permission-rule-to-row-level-permission-rule-manifest.util';
import { buildObjectRecordsPermissionsManifests } from 'src/engine/core-modules/application/application-manifest/utils/build-object-records-permissions-manifests.util';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { fromFlatRoleApplicationToApplicationPermissionGrant } from 'src/engine/metadata-modules/flat-role-application/utils/from-flat-role-application-to-application-permission-grant.util';

const filterAndSortByPosition = <
  TPositioned extends {
    deletedAt: string | null;
    positionInRowLevelPermissionPredicateGroup: number | null;
  },
>(
  positionedEntities: TPositioned[],
): TPositioned[] =>
  positionedEntities
    .filter(({ deletedAt }) => !isDefined(deletedAt))
    .sort(
      (left, right) =>
        (left.positionInRowLevelPermissionPredicateGroup ?? 0) -
        (right.positionInRowLevelPermissionPredicateGroup ?? 0),
    );

// The stored role as the document saveRole takes, so a client edits and sends back what it read
export const fromFlatRoleToRoleManifest = ({
  flatRole,
  flatEntityMaps,
  hasRowLevelPermissionFeature,
}: {
  flatRole: FlatRole;
  flatEntityMaps: Pick<
    AllFlatEntityMaps,
    | 'flatObjectPermissionMaps'
    | 'flatFieldPermissionMaps'
    | 'flatRowLevelPermissionRuleMaps'
    | 'flatRowLevelPermissionPredicateGroupMaps'
    | 'flatRowLevelPermissionPredicateMaps'
    | 'flatRolePermissionFlagMaps'
    | 'flatRoleApplicationMaps'
  >;
  hasRowLevelPermissionFeature: boolean;
}): RoleManifest => {
  const flatPredicateGroups = filterAndSortByPosition(
    findManyFlatEntityByIdInFlatEntityMaps({
      flatEntityIds: flatRole.rowLevelPermissionPredicateGroupIds,
      flatEntityMaps: flatEntityMaps.flatRowLevelPermissionPredicateGroupMaps,
    }),
  );
  const flatPredicates = filterAndSortByPosition(
    findManyFlatEntityByIdInFlatEntityMaps({
      flatEntityIds: flatRole.rowLevelPermissionPredicateIds,
      flatEntityMaps: flatEntityMaps.flatRowLevelPermissionPredicateMaps,
    }),
  );

  const { rules } = nestRowLevelPermissionRuleManifests({
    rules: findManyFlatEntityByIdInFlatEntityMaps({
      flatEntityIds: flatRole.rowLevelPermissionRuleIds,
      flatEntityMaps: flatEntityMaps.flatRowLevelPermissionRuleMaps,
    }).map((flatRowLevelPermissionRule) =>
      fromFlatRowLevelPermissionRuleToRowLevelPermissionRuleManifest({
        flatRowLevelPermissionRule,
      }),
    ),
    predicateGroups: flatPredicateGroups.map((flatPredicateGroup) => ({
      universalIdentifier: flatPredicateGroup.universalIdentifier,
      objectUniversalIdentifier:
        flatPredicateGroup.objectMetadataUniversalIdentifier,
      parentPredicateGroupUniversalIdentifier:
        flatPredicateGroup.parentRowLevelPermissionPredicateGroupUniversalIdentifier,
      rowLevelPermissionRuleUniversalIdentifier:
        flatPredicateGroup.rowLevelPermissionRuleUniversalIdentifier,
      logicalOperator: flatPredicateGroup.logicalOperator,
      position: flatPredicateGroup.positionInRowLevelPermissionPredicateGroup,
    })),
    predicates: flatPredicates.map((flatPredicate) => ({
      universalIdentifier: flatPredicate.universalIdentifier,
      objectUniversalIdentifier:
        flatPredicate.objectMetadataUniversalIdentifier,
      predicateGroupUniversalIdentifier:
        flatPredicate.rowLevelPermissionPredicateGroupUniversalIdentifier,
      rowLevelPermissionRuleUniversalIdentifier:
        flatPredicate.rowLevelPermissionRuleUniversalIdentifier,
      fieldUniversalIdentifier: flatPredicate.fieldMetadataUniversalIdentifier,
      relationFieldUniversalIdentifier:
        flatPredicate.relationFieldMetadataUniversalIdentifier,
      operand: flatPredicate.operand,
      value: flatPredicate.value,
      subFieldName: flatPredicate.subFieldName,
      workspaceMemberFieldUniversalIdentifier:
        flatPredicate.workspaceMemberFieldMetadataUniversalIdentifier,
      workspaceMemberSubFieldName: flatPredicate.workspaceMemberSubFieldName,
      workspaceMemberRelationFieldUniversalIdentifier:
        flatPredicate.workspaceMemberRelationFieldMetadataUniversalIdentifier,
      workspaceMemberRelationFilterFieldUniversalIdentifier:
        flatPredicate.workspaceMemberRelationFilterFieldMetadataUniversalIdentifier,
      workspaceMemberRelationFilterValues:
        flatPredicate.workspaceMemberRelationFilterValues,
      position: flatPredicate.positionInRowLevelPermissionPredicateGroup,
    })),
  });

  const fieldRestrictions = findManyFlatEntityByIdInFlatEntityMaps({
    flatEntityIds: flatRole.fieldPermissionIds,
    flatEntityMaps: flatEntityMaps.flatFieldPermissionMaps,
  })
    .filter(
      ({
        rowLevelPermissionPredicateGroupUniversalIdentifier,
        rowLevelPermissionRuleUniversalIdentifier,
      }) =>
        !isDefined(rowLevelPermissionPredicateGroupUniversalIdentifier) ||
        (hasRowLevelPermissionFeature &&
          isDefined(rowLevelPermissionRuleUniversalIdentifier)),
    )
    .map((flatFieldPermission) => ({
      universalIdentifier: flatFieldPermission.universalIdentifier,
      applicationUniversalIdentifier:
        flatFieldPermission.applicationUniversalIdentifier,
      roleUniversalIdentifier: flatFieldPermission.roleUniversalIdentifier,
      objectUniversalIdentifier:
        flatFieldPermission.objectMetadataUniversalIdentifier,
      fieldUniversalIdentifier:
        flatFieldPermission.fieldMetadataUniversalIdentifier,
      rowLevelPermissionRuleUniversalIdentifier:
        flatFieldPermission.rowLevelPermissionRuleUniversalIdentifier,
      canReadFieldValue: flatFieldPermission.canReadFieldValue ?? null,
      canUpdateFieldValue: flatFieldPermission.canUpdateFieldValue ?? null,
    }));

  const roleManifest = fromFlatRoleToLegacyCompliantRoleManifest({
    flatRole,
    children: {
      permissionFlagUniversalIdentifiers:
        findManyFlatEntityByIdInFlatEntityMaps({
          flatEntityIds: flatRole.rolePermissionFlagIds,
          flatEntityMaps: flatEntityMaps.flatRolePermissionFlagMaps,
        }).map(
          ({ permissionFlagUniversalIdentifier }) =>
            permissionFlagUniversalIdentifier,
        ),
      applicationPermissions: findManyFlatEntityByIdInFlatEntityMaps({
        flatEntityIds: flatRole.roleApplicationIds,
        flatEntityMaps: flatEntityMaps.flatRoleApplicationMaps,
      }).map((flatRoleApplication) =>
        fromFlatRoleApplicationToApplicationPermissionGrant({
          flatRoleApplication,
        }),
      ),
    },
  });

  return {
    ...roleManifest,
    recordsPermissions: {
      ...roleManifest.recordsPermissions,
      objects: buildObjectRecordsPermissionsManifests({
        allRecordsPermissions: findManyFlatEntityByIdInFlatEntityMaps({
          flatEntityIds: flatRole.objectPermissionIds,
          flatEntityMaps: flatEntityMaps.flatObjectPermissionMaps,
        }).map((flatObjectPermission) =>
          fromFlatObjectPermissionToObjectRecordsPermissionsManifest({
            flatObjectPermission,
          }),
        ),
        // saveRole keeps the stored rules and rejects declared ones without the feature
        rowLevelPermissionRules: hasRowLevelPermissionFeature ? rules : [],
        fieldRestrictions,
      }),
    },
  };
};
