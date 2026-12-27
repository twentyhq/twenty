import { type FlatRoleApplication } from 'src/engine/metadata-modules/flat-role-application/types/flat-role-application.type';
import { type RoleApplicationDTO } from 'src/engine/metadata-modules/role-application/dtos/role-application.dto';

export const fromFlatRoleApplicationToRoleApplicationDto = ({
  id,
  roleId,
  authorizedApplicationId,
  authorizedApplicationUniversalIdentifier,
  canAccessApplication,
  canAccessAllPermissionFlags,
}: FlatRoleApplication): RoleApplicationDTO => ({
  id,
  roleId,
  authorizedApplicationId,
  authorizedApplicationUniversalIdentifier,
  canAccessApplication,
  canAccessAllPermissionFlags,
});
