import {
  nestRowLevelPermissionRuleManifests,
  type RoleManifest,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { fromFlatFieldPermissionToFieldRestriction } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-field-permission-to-field-restriction.util';
import { fromFlatObjectPermissionToObjectRecordsPermissionsManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-object-permission-to-object-records-permissions-manifest.util';
import { fromFlatRoleToLegacyCompliantRoleManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-role-to-legacy-compliant-role-manifest.util';
import { fromFlatRowLevelPermissionPredicateGroupToLegacyRowLevelPermissionPredicateGroupManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-row-level-permission-predicate-group-to-legacy-row-level-permission-predicate-group-manifest.util';
import { fromFlatRowLevelPermissionPredicateToLegacyRowLevelPermissionPredicateManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-row-level-permission-predicate-to-legacy-row-level-permission-predicate-manifest.util';
import { fromFlatRowLevelPermissionRuleToRowLevelPermissionRuleManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-row-level-permission-rule-to-row-level-permission-rule-manifest.util';
import { buildObjectRecordsPermissionsManifests } from 'src/engine/core-modules/application/application-manifest/utils/build-object-records-permissions-manifests.util';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { fromFlatRoleApplicationToApplicationPermissionGrant } from 'src/engine/metadata-modules/flat-role-application/utils/from-flat-role-application-to-application-permission-grant.util';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { type RoleDocumentFlatEntityMapsKey } from 'src/engine/metadata-modules/role/types/role-document-flat-entity-maps.type';
import { findRoleUniversalFlatEntityMaps } from 'src/engine/metadata-modules/role/utils/find-role-universal-flat-entity-maps.util';

const getFlatEntities = <TFlatEntity>(flatEntityMaps: {
  byUniversalIdentifier: Partial<Record<string, TFlatEntity>>;
}): TFlatEntity[] =>
  Object.values(flatEntityMaps.byUniversalIdentifier).filter(isDefined);

const byPosition = (
  left: { position?: number | null },
  right: { position?: number | null },
) => (left.position ?? 0) - (right.position ?? 0);

// The document saveRole takes, so a stored role can be read, changed and saved back
export const fromFlatRoleToRoleManifest = ({
  flatRole,
  flatEntityMaps,
  hasRowLevelPermissionFeature,
}: {
  flatRole: FlatRole;
  flatEntityMaps: Pick<AllFlatEntityMaps, RoleDocumentFlatEntityMapsKey>;
  hasRowLevelPermissionFeature: boolean;
}): RoleManifest => {
  const stored = findRoleUniversalFlatEntityMaps({ flatRole, flatEntityMaps });

  const { rules } = nestRowLevelPermissionRuleManifests({
    rules: hasRowLevelPermissionFeature
      ? getFlatEntities(stored.flatRowLevelPermissionRuleMaps).map(
          (flatRowLevelPermissionRule) =>
            fromFlatRowLevelPermissionRuleToRowLevelPermissionRuleManifest({
              flatRowLevelPermissionRule,
            }),
        )
      : [],
    predicateGroups: getFlatEntities(
      stored.flatRowLevelPermissionPredicateGroupMaps,
    )
      .filter(({ deletedAt }) => !isDefined(deletedAt))
      .map((flatRowLevelPermissionPredicateGroup) => ({
        ...fromFlatRowLevelPermissionPredicateGroupToLegacyRowLevelPermissionPredicateGroupManifest(
          { flatRowLevelPermissionPredicateGroup },
        ),
        rowLevelPermissionRuleUniversalIdentifier:
          flatRowLevelPermissionPredicateGroup.rowLevelPermissionRuleUniversalIdentifier,
      }))
      .sort(byPosition),
    predicates: getFlatEntities(stored.flatRowLevelPermissionPredicateMaps)
      .filter(({ deletedAt }) => !isDefined(deletedAt))
      .map((flatRowLevelPermissionPredicate) => ({
        ...fromFlatRowLevelPermissionPredicateToLegacyRowLevelPermissionPredicateManifest(
          { flatRowLevelPermissionPredicate },
        ),
        rowLevelPermissionRuleUniversalIdentifier:
          flatRowLevelPermissionPredicate.rowLevelPermissionRuleUniversalIdentifier,
      }))
      .sort(byPosition),
  });

  const roleManifest = fromFlatRoleToLegacyCompliantRoleManifest({
    flatRole,
    children: {
      permissionFlagUniversalIdentifiers: getFlatEntities(
        stored.flatRolePermissionFlagMaps,
      ).map(
        ({ permissionFlagUniversalIdentifier }) =>
          permissionFlagUniversalIdentifier,
      ),
      applicationPermissions: getFlatEntities(
        stored.flatRoleApplicationMaps,
      ).map((flatRoleApplication) =>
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
      // saveRole finds stored rows by object and field, and a declared identifier would keep an emptied row
      objects: buildObjectRecordsPermissionsManifests({
        allRecordsPermissions: getFlatEntities(
          stored.flatObjectPermissionMaps,
        ).map((flatObjectPermission) =>
          fromFlatObjectPermissionToObjectRecordsPermissionsManifest({
            flatObjectPermission,
          }),
        ),
        rowLevelPermissionRules: rules,
        fieldRestrictions: getFlatEntities(stored.flatFieldPermissionMaps)
          // Without its rule, a rule's restriction would hide the field on every record
          .filter(
            ({
              rowLevelPermissionPredicateGroupUniversalIdentifier,
              rowLevelPermissionRuleUniversalIdentifier,
            }) =>
              !isDefined(rowLevelPermissionPredicateGroupUniversalIdentifier) ||
              (hasRowLevelPermissionFeature &&
                isDefined(rowLevelPermissionRuleUniversalIdentifier)),
          )
          .map((flatFieldPermission) =>
            fromFlatFieldPermissionToFieldRestriction({ flatFieldPermission }),
          ),
      }).map(
        ({
          universalIdentifier: _universalIdentifier,
          fieldPermissionIdentifiers: _fieldPermissionIdentifiers,
          rowLevelRecordsPermissions,
          ...objectRecordsPermissions
        }) => ({
          ...objectRecordsPermissions,
          ...(isDefined(rowLevelRecordsPermissions)
            ? {
                rowLevelRecordsPermissions: rowLevelRecordsPermissions.map(
                  ({
                    fieldPermissionIdentifiers: _ruleFieldPermissionIdentifiers,
                    ...rule
                  }) => rule,
                ),
              }
            : {}),
        }),
      ),
    },
  };
};
