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
  permissionFlagUniversalIdentifiers: string[];
};

export type PermissionsApprovalPayload = {
  approvedVersion: string;
  approvedPermissions: ApprovedPermissions;
};
