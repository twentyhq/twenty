import { type PermissionFlagPermissionType } from 'src/engine/metadata-modules/permission-flag/constants/permission-flag-permission-type.constant';

export type PermissionFlagReference = {
  universalIdentifier: string;
  permissionType: PermissionFlagPermissionType;
  applicationUniversalIdentifier: string;
};
