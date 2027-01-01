import { type RolePermissionFlagScope } from 'src/engine/metadata-modules/role-permission-flag/types/role-permission-flag-scope.type';

export const isRolePermissionFlagOnOneItem = ({
  scope,
}: {
  scope: RolePermissionFlagScope;
}): boolean => scope === 'ONE_ITEM';
