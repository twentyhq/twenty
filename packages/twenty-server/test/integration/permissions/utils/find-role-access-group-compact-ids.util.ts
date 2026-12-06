import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type AccessGroupReadService } from 'src/engine/permissions/internal/access-group/services/access-group-read.service';
import { type PermissionsMetadataMapsService } from 'src/engine/permissions/internal/combine/services/permissions-metadata-maps.service';
import { buildRolePermissionsPrincipals } from 'src/engine/permissions/internal/principal/utils/build-role-permissions-principals.util';

export const findRoleAccessGroupCompactIds = async ({
  workspaceId,
  roleId,
  objectMetadataId,
}: {
  workspaceId: string;
  roleId: string;
  objectMetadataId: string;
}): Promise<number[]> => {
  const { rlsWorkspaceMemberPredicates } =
    await getAppProviderByClassName<PermissionsMetadataMapsService>(
      'PermissionsMetadataMapsService',
    ).load({ workspaceId });

  return getAppProviderByClassName<AccessGroupReadService>(
    'AccessGroupReadService',
  ).findPrincipalsAccessGroupCompactIds({
    principals: buildRolePermissionsPrincipals({
      workspaceId,
      roleIds: [roleId],
    }),
    rlsWorkspaceMemberPredicates,
    objectMetadataId,
    operationType: 'read',
  });
};
