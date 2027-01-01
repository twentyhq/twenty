import { type ApplicationPermissionGrant } from '@/application/rolePermissionGrantsSchema';

// A grant names what it allows, so an omitted access is denied
export const resolveApplicationPermissionGrant = ({
  applicationUniversalIdentifier,
  canAccessApplication,
  canAccessAllPermissionFlags,
}: ApplicationPermissionGrant): Required<ApplicationPermissionGrant> => ({
  applicationUniversalIdentifier,
  canAccessApplication: canAccessApplication ?? false,
  canAccessAllPermissionFlags: canAccessAllPermissionFlags ?? false,
});
