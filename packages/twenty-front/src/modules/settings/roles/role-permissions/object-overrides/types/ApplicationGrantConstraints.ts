import { type RoleManifest } from 'twenty-shared/application';

export type ApplicationGrantConstraints = {
  requestedRole: Partial<RoleManifest>;
  grantedRole: Partial<RoleManifest>;
  applicationName: string;
};
