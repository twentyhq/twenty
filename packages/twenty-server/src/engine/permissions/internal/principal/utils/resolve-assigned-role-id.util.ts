/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatRoleTarget } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target.type';
import { findFlatRoleTargetFromForeignKey } from 'src/engine/metadata-modules/flat-role-target/utils/find-flat-role-target-from-foreign-key.util';
import { resolveApplicationRoleId } from 'src/engine/permissions/internal/principal/utils/resolve-application-role-id.util';

export const resolveAssignedRoleId = ({
  authContext,
  flatRoleTargetMaps,
  flatRoleTargetByApplicationIdMaps,
}: {
  authContext: WorkspaceAuthContext;
  flatRoleTargetByApplicationIdMaps: Partial<
    Record<string, Pick<FlatRoleTarget, 'roleId'>>
  >;
} & Pick<AllFlatEntityMaps, 'flatRoleTargetMaps'>): string | undefined => {
  switch (authContext.type) {
    case 'user':
      return findFlatRoleTargetFromForeignKey({
        flatRoleTargetMaps,
        targetMetadataForeignKey: 'userWorkspaceId',
        targetId: authContext.userWorkspaceId,
      })?.roleId;
    case 'apiKey':
      return findFlatRoleTargetFromForeignKey({
        flatRoleTargetMaps,
        targetMetadataForeignKey: 'apiKeyId',
        targetId: authContext.apiKey.id,
      })?.roleId;
    case 'application':
      return isDefined(authContext.agentId)
        ? findFlatRoleTargetFromForeignKey({
            flatRoleTargetMaps,
            targetMetadataForeignKey: 'agentId',
            targetId: authContext.agentId,
          })?.roleId
        : resolveApplicationRoleId({
            application: authContext.application,
            workspaceCustomApplicationId:
              authContext.workspace.workspaceCustomApplicationId,
            flatRoleTargetByApplicationIdMaps,
          });
    default:
      return undefined;
  }
};
