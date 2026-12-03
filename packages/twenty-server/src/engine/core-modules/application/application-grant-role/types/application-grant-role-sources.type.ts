import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatRoleTarget } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';

export type ApplicationGrantRoleSources = {
  flatApplication: FlatApplication;
  workspaceCustomFlatApplication: FlatApplication;
  requestedFlatRole: FlatRole | undefined;
  grantFlatRole: FlatRole | undefined;
  grantFlatRoleTarget: FlatRoleTarget | undefined;
  flatEntityMaps: Pick<
    AllFlatEntityMaps,
    | 'flatRoleMaps'
    | 'flatRoleTargetMaps'
    | 'flatObjectPermissionMaps'
    | 'flatFieldPermissionMaps'
    | 'flatRolePermissionFlagMaps'
    | 'flatRowLevelPermissionPredicateMaps'
    | 'flatRowLevelPermissionPredicateGroupMaps'
    | 'flatRowLevelPermissionRuleMaps'
  >;
  ownObjectUniversalIdentifiers: ReadonlySet<string>;
};
