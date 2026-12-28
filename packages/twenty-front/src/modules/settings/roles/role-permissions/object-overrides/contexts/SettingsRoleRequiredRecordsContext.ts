import { createContext } from 'react';
import { type RoleManifest } from 'twenty-shared/application';

export type SettingsRoleRequiredRecords = {
  requestedRole: Partial<Pick<RoleManifest, 'recordsPermissions'>>;
  grantedRole: Partial<Pick<RoleManifest, 'recordsPermissions'>>;
  requiredReason: string;
};

// Set by an app's Access tab: what the app requests and was granted can't be turned off there
export const SettingsRoleRequiredRecordsContext = createContext<
  SettingsRoleRequiredRecords | undefined
>(undefined);
