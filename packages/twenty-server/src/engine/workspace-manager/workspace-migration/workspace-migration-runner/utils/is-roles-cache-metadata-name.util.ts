import { type AllMetadataName } from 'twenty-shared/metadata';

import { ROLES_ACCESS_ROWS_REQUIREMENT } from 'src/engine/metadata-modules/role/constants/roles-access-rows-requirement.constant';
import { ROLES_PERMISSIONS_ROWS_REQUIREMENT } from 'src/engine/metadata-modules/role/constants/roles-permissions-rows-requirement.constant';

export const isRolesCacheMetadataName = (metadataName: AllMetadataName) =>
  metadataName in ROLES_PERMISSIONS_ROWS_REQUIREMENT ||
  metadataName in ROLES_ACCESS_ROWS_REQUIREMENT;
