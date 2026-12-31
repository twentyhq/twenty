import {
  type ItemPermissionFlagType,
  type TwentyPermissionFlag,
} from '@/application/twentyPermissionFlagType';
import { type PermissionFlagType } from '@/constants/PermissionFlagType';
import { PERMISSION_FLAG_TYPE_BY_ITEM_PERMISSION_FLAG } from '@/constants/PermissionFlagTypeByItemPermissionFlag';

const isItemPermissionFlag = (
  permissionFlag: TwentyPermissionFlag,
): permissionFlag is ItemPermissionFlagType =>
  permissionFlag in PERMISSION_FLAG_TYPE_BY_ITEM_PERMISSION_FLAG;

export const getGrantingPermissionFlagType = (
  permissionFlag: TwentyPermissionFlag,
): PermissionFlagType | null =>
  isItemPermissionFlag(permissionFlag)
    ? PERMISSION_FLAG_TYPE_BY_ITEM_PERMISSION_FLAG[permissionFlag]
    : permissionFlag;
