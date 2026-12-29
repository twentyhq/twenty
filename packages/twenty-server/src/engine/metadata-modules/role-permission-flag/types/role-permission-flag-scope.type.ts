import { type ROLE_PERMISSION_FLAG_SCOPES } from 'src/engine/metadata-modules/role-permission-flag/constants/role-permission-flag-scopes.constant';

export type RolePermissionFlagScope =
  (typeof ROLE_PERMISSION_FLAG_SCOPES)[number];
