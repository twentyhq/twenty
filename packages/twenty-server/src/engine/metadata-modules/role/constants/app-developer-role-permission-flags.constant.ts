import { PermissionFlagType } from 'twenty-shared/constants';

export const APP_DEVELOPER_ROLE_PERMISSION_FLAGS = [
  PermissionFlagType.BILLING,
  PermissionFlagType.WORKSPACE_MEMBERS,
  PermissionFlagType.API_KEYS_AND_WEBHOOKS,
  PermissionFlagType.APPLICATIONS,
  PermissionFlagType.MARKETPLACE_APPS,
  PermissionFlagType.WORKSPACE,
  PermissionFlagType.ROLES,
  PermissionFlagType.UPLOAD_FILE,
] as const satisfies PermissionFlagType[];
