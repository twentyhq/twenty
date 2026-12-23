import { type RecordsPermissions } from './recordsPermissionActionType';
import { type ApplicationPermissionGrant } from './rolePermissionGrantsSchema';

export type ApprovedRecordsPermissions = RecordsPermissions;

// the grants shape with every switch resolved: true marks what the approval grants
export type ApprovedPermissions = {
  recordsPermissions: ApprovedRecordsPermissions & {
    objects: (ApprovedRecordsPermissions & {
      objectUniversalIdentifier: string;
    })[];
  };
  canUpdateAllSettings: boolean;
  canAccessAllTools: boolean;
  canAccessAllInboxChannels?: boolean;
  canAccessAllAgentChatChannels: boolean;
  canAccessAllApplications: boolean;
  applicationPermissions: ApplicationPermissionGrant[];
  permissionFlagUniversalIdentifiers: string[];
};

export type PermissionsApprovalPayload = {
  approvedVersion: string;
  approvedPermissions: ApprovedPermissions;
};
