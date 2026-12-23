import { type DeclaredRoleGrants } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type FlatObjectPermission } from 'src/engine/metadata-modules/flat-object-permission/types/flat-object-permission.type';
import { type FlatRoleApplication } from 'src/engine/metadata-modules/flat-role-application/types/flat-role-application.type';
import { fromFlatRoleApplicationToApplicationPermissionGrant } from 'src/engine/metadata-modules/flat-role-application/utils/from-flat-role-application-to-application-permission-grant.util';
import { type FlatRolePermissionFlag } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { type FlatRowLevelPermissionRule } from 'src/engine/metadata-modules/row-level-permission-predicate/types/flat-row-level-permission-rule.type';
import { type UniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-maps.type';

// the entity boundary: role, object permission and rule columns become the grants vocabulary here only;
// a rule keeps what it grants, its predicates do not matter to what a role can reach
export const fromFlatRoleToRolePermissionGrants = ({
  flatRole,
  flatObjectPermissionMaps,
  flatRolePermissionFlagMaps,
  flatRoleApplicationMaps,
  flatRowLevelPermissionRuleMaps,
}: {
  flatRole: FlatRole;
  flatObjectPermissionMaps: UniversalFlatEntityMaps<FlatObjectPermission>;
  flatRolePermissionFlagMaps: UniversalFlatEntityMaps<FlatRolePermissionFlag>;
  flatRoleApplicationMaps: UniversalFlatEntityMaps<FlatRoleApplication>;
  flatRowLevelPermissionRuleMaps?: UniversalFlatEntityMaps<FlatRowLevelPermissionRule>;
}): DeclaredRoleGrants => {
  const flatRowLevelPermissionRules =
    flatRole.rowLevelPermissionRuleUniversalIdentifiers
      .map(
        (universalIdentifier) =>
          flatRowLevelPermissionRuleMaps?.byUniversalIdentifier[
            universalIdentifier
          ],
      )
      .filter(isDefined);
  const flatObjectPermissions = flatRole.objectPermissionUniversalIdentifiers
    .map(
      (universalIdentifier) =>
        flatObjectPermissionMaps.byUniversalIdentifier[universalIdentifier],
    )
    .filter(isDefined);
  const objectUniversalIdentifiers = new Set(
    [...flatObjectPermissions, ...flatRowLevelPermissionRules].map(
      ({ objectMetadataUniversalIdentifier }) =>
        objectMetadataUniversalIdentifier,
    ),
  );

  return {
    recordsPermissions: {
      canReadAllRecords: flatRole.canReadAllObjectRecords,
      canCreateAllRecords: flatRole.canCreateAllObjectRecords,
      canUpdateAllRecords: flatRole.canUpdateAllObjectRecords,
      canSoftDeleteAllRecords: flatRole.canSoftDeleteAllObjectRecords,
      canDestroyAllRecords: flatRole.canDestroyAllObjectRecords,
      objects: [...objectUniversalIdentifiers].map(
        (objectUniversalIdentifier) => {
          const flatObjectPermission = flatObjectPermissions.find(
            ({ objectMetadataUniversalIdentifier }) =>
              objectMetadataUniversalIdentifier === objectUniversalIdentifier,
          );

          return {
            objectUniversalIdentifier,
            canReadAllRecords:
              flatObjectPermission?.canReadObjectRecords ?? undefined,
            // the runtime falls back to the role for a null create column, not to update
            canCreateAllRecords:
              flatObjectPermission?.canCreateObjectRecords ??
              (isDefined(flatObjectPermission?.canUpdateObjectRecords)
                ? flatRole.canCreateAllObjectRecords
                : undefined),
            canUpdateAllRecords:
              flatObjectPermission?.canUpdateObjectRecords ?? undefined,
            canSoftDeleteAllRecords:
              flatObjectPermission?.canSoftDeleteObjectRecords ?? undefined,
            canDestroyAllRecords:
              flatObjectPermission?.canDestroyObjectRecords ?? undefined,
            rowLevelRecordsPermissions: flatRowLevelPermissionRules
              .filter(
                ({ objectMetadataUniversalIdentifier }) =>
                  objectMetadataUniversalIdentifier ===
                  objectUniversalIdentifier,
              )
              .map((flatRowLevelPermissionRule) => ({
                universalIdentifier:
                  flatRowLevelPermissionRule.universalIdentifier,
                canReadRecords: flatRowLevelPermissionRule.canReadRecords,
                canCreateRecords: flatRowLevelPermissionRule.canCreateRecords,
                canUpdateRecords: flatRowLevelPermissionRule.canUpdateRecords,
                canSoftDeleteRecords:
                  flatRowLevelPermissionRule.canSoftDeleteRecords,
                canDestroyRecords: flatRowLevelPermissionRule.canDestroyRecords,
              })),
          };
        },
      ),
    },
    canUpdateAllSettings: flatRole.canUpdateAllSettings,
    canAccessAllTools: flatRole.canAccessAllTools,
    canAccessAllInboxChannels: flatRole.canAccessAllAgentChatChannels,
    canAccessAllApplications: flatRole.canAccessAllApplications,
    applicationPermissions: flatRole.roleApplicationUniversalIdentifiers
      .map(
        (universalIdentifier) =>
          flatRoleApplicationMaps.byUniversalIdentifier[universalIdentifier],
      )
      .filter(isDefined)
      .map((flatRoleApplication) =>
        fromFlatRoleApplicationToApplicationPermissionGrant({
          flatRoleApplication,
        }),
      ),
    permissionFlagUniversalIdentifiers:
      flatRole.rolePermissionFlagUniversalIdentifiers
        .map(
          (universalIdentifier) =>
            flatRolePermissionFlagMaps.byUniversalIdentifier[
              universalIdentifier
            ]?.permissionFlagUniversalIdentifier,
        )
        .filter(isDefined),
  };
};
