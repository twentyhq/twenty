import { type ApplicationGrants } from 'src/engine/permissions/role/types/application-grants.type';
import { type PermissionFlagGrants } from 'src/engine/permissions/role/types/permission-flag-grants.type';
import { type PermissionFlagReference } from 'src/engine/permissions/role/types/permission-flag-reference.type';
import { buildGrantsRoleAccess } from 'src/engine/permissions/role/utils/build-grants-role-access.util';
import { isPermissionFlagGrantedByRoleAccess } from 'src/engine/permissions/role/utils/is-permission-flag-granted-by-role-access.util';

export const isPermissionFlagGrantedByGrants = ({
  permissionFlagGrants,
  applicationGrants,
  permissionFlag,
}: {
  permissionFlagGrants: PermissionFlagGrants;
  applicationGrants: ApplicationGrants;
  permissionFlag: PermissionFlagReference;
}): boolean =>
  isPermissionFlagGrantedByRoleAccess({
    roleAccess: buildGrantsRoleAccess({
      permissionFlagGrants,
      applicationGrants,
    }),
    permissionFlag,
  });
