import { type RoleAccess } from 'twenty-shared/application';

// Like the ORM, a role missing from the cache grants nothing
export const MISSING_ROLE_ACCESS: RoleAccess = {
  canUpdateAllSettings: false,
  canAccessAllTools: false,
  canAccessAllApplications: false,
  permissionFlagUniversalIdentifiers: [],
  applicationAccessByUniversalIdentifier: {},
};
