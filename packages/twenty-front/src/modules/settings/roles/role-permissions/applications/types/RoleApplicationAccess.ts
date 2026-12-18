import { type RoleApplication } from '~/generated-metadata/graphql';

export type RoleApplicationAccess = Pick<
  RoleApplication,
  'canAccessApplication' | 'canAccessAllPermissionFlags'
>;
