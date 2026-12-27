import { type PermissionFlagType } from '@/constants/PermissionFlagType';
import { type PERMISSION_FLAG_TYPE_BY_ITEM_PERMISSION_FLAG } from '@/constants/PermissionFlagTypeByItemPermissionFlag';

export type ItemPermissionFlag =
  keyof typeof PERMISSION_FLAG_TYPE_BY_ITEM_PERMISSION_FLAG;

export type TwentyPermissionFlag = PermissionFlagType | ItemPermissionFlag;
