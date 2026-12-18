import { type FlatRoleApplication } from 'src/engine/metadata-modules/flat-role-application/types/flat-role-application.type';

export type ApplicationPermission = Pick<
  FlatRoleApplication,
  'canAccessApplication' | 'canAccessAllPermissionFlags'
>;
