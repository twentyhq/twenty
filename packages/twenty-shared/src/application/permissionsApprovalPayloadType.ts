import { type ApplicationPermissionGrant } from './rolePermissionGrantsSchema';
import { type AllRecordsPermissionsManifest } from './roleManifestType';

export type ApprovedRecordsPermissions =
  Required<AllRecordsPermissionsManifest>;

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
  applicationPermissions: Required<ApplicationPermissionGrant>[];
  permissionFlagUniversalIdentifiers: string[];
};

export type PermissionsApprovalPayload = {
  approvedVersion: string;
  approvedPermissions: ApprovedPermissions;
};
