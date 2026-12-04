/* @license Enterprise */

import { type RlsCache } from 'src/engine/permissions/internal/rls/types/rls-cache.type';
import { buildRlsCache } from 'src/engine/permissions/internal/rls/utils/build-rls-cache.util';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

export const withRlsCache = <
  TMetadataMaps extends {
    rolesPermissions: Record<string, RoleRecordsPermissions>;
  },
>(
  metadataMaps: TMetadataMaps,
): TMetadataMaps & {
  rlsCache: RlsCache;
} => ({
  ...metadataMaps,
  rlsCache: buildRlsCache(metadataMaps.rolesPermissions),
});
