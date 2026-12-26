import { isDefined } from 'twenty-shared/utils';

import { getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/get-sub-universal-flat-entity-by-universal-identifiers-maps-or-throw.util';
import { type RoleDocumentUniversalFlatEntityMaps } from 'src/engine/metadata-modules/role/types/role-document-flat-entity-maps.type';
import { toUniversalFlatEntityMaps } from 'src/engine/metadata-modules/role/utils/to-universal-flat-entity-maps.util';
import { type UniversalFlatRole } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role.type';

export const findRoleUniversalFlatEntityMaps = ({
  flatRole,
  flatEntityMaps,
}: {
  flatRole: UniversalFlatRole | undefined;
  flatEntityMaps: RoleDocumentUniversalFlatEntityMaps;
}): RoleDocumentUniversalFlatEntityMaps => {
  return {
    flatRoleMaps: toUniversalFlatEntityMaps(
      isDefined(flatRole) ? [flatRole] : [],
    ),
    flatObjectPermissionMaps:
      getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow({
        universalFlatEntityMaps: flatEntityMaps.flatObjectPermissionMaps,
        universalIdentifiers:
          flatRole?.objectPermissionUniversalIdentifiers ?? [],
      }),
    flatFieldPermissionMaps:
      getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow({
        universalFlatEntityMaps: flatEntityMaps.flatFieldPermissionMaps,
        universalIdentifiers:
          flatRole?.fieldPermissionUniversalIdentifiers ?? [],
      }),
    flatRowLevelPermissionRuleMaps:
      getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow({
        universalFlatEntityMaps: flatEntityMaps.flatRowLevelPermissionRuleMaps,
        universalIdentifiers:
          flatRole?.rowLevelPermissionRuleUniversalIdentifiers ?? [],
      }),
    flatRowLevelPermissionPredicateGroupMaps:
      getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow({
        universalFlatEntityMaps:
          flatEntityMaps.flatRowLevelPermissionPredicateGroupMaps,
        universalIdentifiers:
          flatRole?.rowLevelPermissionPredicateGroupUniversalIdentifiers ?? [],
      }),
    flatRowLevelPermissionPredicateMaps:
      getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow({
        universalFlatEntityMaps:
          flatEntityMaps.flatRowLevelPermissionPredicateMaps,
        universalIdentifiers:
          flatRole?.rowLevelPermissionPredicateUniversalIdentifiers ?? [],
      }),
    flatRolePermissionFlagMaps:
      getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow({
        universalFlatEntityMaps: flatEntityMaps.flatRolePermissionFlagMaps,
        universalIdentifiers:
          flatRole?.rolePermissionFlagUniversalIdentifiers ?? [],
      }),
    flatRoleApplicationMaps:
      getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow({
        universalFlatEntityMaps: flatEntityMaps.flatRoleApplicationMaps,
        universalIdentifiers:
          flatRole?.roleApplicationUniversalIdentifiers ?? [],
      }),
  };
};
