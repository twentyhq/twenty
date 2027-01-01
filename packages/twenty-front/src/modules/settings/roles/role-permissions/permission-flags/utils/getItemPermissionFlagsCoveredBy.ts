import {
  getGrantingPermissionFlagType,
  type ItemPermissionFlagType,
} from 'twenty-shared/application';
import {
  ItemPermissionFlag,
  type PermissionFlagType,
} from 'twenty-shared/constants';

export const getItemPermissionFlagsCoveredBy = (
  permissionFlagType: PermissionFlagType,
): ItemPermissionFlagType[] =>
  Object.values(ItemPermissionFlag).filter(
    (itemPermissionFlag) =>
      getGrantingPermissionFlagType(itemPermissionFlag) === permissionFlagType,
  );
