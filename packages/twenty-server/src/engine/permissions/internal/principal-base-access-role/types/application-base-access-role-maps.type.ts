import { type FlatApplicationCacheMaps } from 'src/engine/core-modules/application/types/flat-application-cache-maps.type';
import { type RoleIdsByTarget } from 'src/engine/metadata-modules/role-target/types/role-ids-by-target.type';

export type ApplicationBaseAccessRoleMaps = {
  flatApplicationMaps: Pick<FlatApplicationCacheMaps, 'byId'>;
  roleIdsByTarget: Pick<RoleIdsByTarget, 'targetApplicationId'>;
};
