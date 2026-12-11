/* @license Enterprise */

import { type RlsWorkspaceMemberPredicates } from 'src/engine/permissions/internal/rls/types/rls-workspace-member-predicates.type';
import { buildRlsWorkspaceMemberPredicates } from 'src/engine/permissions/internal/rls/utils/build-rls-workspace-member-predicates.util';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

export const withRlsWorkspaceMemberPredicates = <
  TMetadataMaps extends {
    rolesPermissions: Record<string, RoleRecordsPermissions>;
  },
>(
  metadataMaps: TMetadataMaps,
): TMetadataMaps & {
  rlsWorkspaceMemberPredicates: RlsWorkspaceMemberPredicates;
} => ({
  ...metadataMaps,
  rlsWorkspaceMemberPredicates: buildRlsWorkspaceMemberPredicates(
    metadataMaps.rolesPermissions,
  ),
});
