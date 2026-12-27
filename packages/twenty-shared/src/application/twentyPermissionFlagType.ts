import { type ItemPermissionFlag } from '@/constants/ItemPermissionFlag';
import { type PermissionFlagType } from '@/constants/PermissionFlagType';

export type ItemPermissionFlagType =
  (typeof ItemPermissionFlag)[keyof typeof ItemPermissionFlag];

export type TwentyPermissionFlag = PermissionFlagType | ItemPermissionFlagType;
