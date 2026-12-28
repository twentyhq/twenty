import { type RoleManifest } from 'twenty-shared/application';

export type ApplicationGrantConstraints = {
  requestedRole: Partial<Pick<RoleManifest, 'recordsPermissions'>>;
  grantedRole: Partial<Pick<RoleManifest, 'recordsPermissions'>>;
  applicationName: string;
};
