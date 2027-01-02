import {
  type ItemPermissionFlagType,
  type TwentyPermissionFlag,
} from '@/application/twentyPermissionFlagType';
import { type PermissionFlagType } from '@/constants/PermissionFlagType';
import { PERMISSION_FLAG_TYPES_BY_ITEM_PERMISSION_FLAG } from '@/constants/PermissionFlagTypesByItemPermissionFlag';

const isItemPermissionFlag = (
  permissionFlag: TwentyPermissionFlag,
): permissionFlag is ItemPermissionFlagType =>
  permissionFlag in PERMISSION_FLAG_TYPES_BY_ITEM_PERMISSION_FLAG;

export const getGrantingPermissionFlagTypes = (
  permissionFlag: TwentyPermissionFlag,
): readonly PermissionFlagType[] =>
  isItemPermissionFlag(permissionFlag)
    ? PERMISSION_FLAG_TYPES_BY_ITEM_PERMISSION_FLAG[permissionFlag]
    : [permissionFlag];
