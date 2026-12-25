import { type RecordsPermissions } from './recordsPermissionActionType';
import { type ApplicationPermissionGrant } from './rolePermissionGrantsSchema';

export type ApprovedRecordsPermissions = RecordsPermissions;

export type ApprovedPermissions = {
  recordsPermissions: ApprovedRecordsPermissions & {
    objects: (ApprovedRecordsPermissions & {
      objectUniversalIdentifier: string;
    })[];
  };
  canUpdateAllSettings: boolean;
  canAccessAllTools: boolean;
  canAccessAllInboxChannels: boolean;
  canAccessAllApplications: boolean;
  applicationPermissions: Required<ApplicationPermissionGrant>[];
  permissionFlagUniversalIdentifiers: string[];
};

export type PermissionsApprovalPayload = {
  approvedVersion: string;
  approvedPermissions: ApprovedPermissions;
};
