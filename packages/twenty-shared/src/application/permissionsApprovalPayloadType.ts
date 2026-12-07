export const APPLICATION_RECORDS_PERMISSIONS = [
  'CAN_READ_ALL_RECORDS',
  'CAN_CREATE_ALL_RECORDS',
  'CAN_UPDATE_ALL_RECORDS',
  'CAN_SOFT_DELETE_ALL_RECORDS',
  'CAN_DESTROY_ALL_RECORDS',
] as const;

export type ApprovedRecordsPermission =
  (typeof APPLICATION_RECORDS_PERMISSIONS)[number];

export const APPLICATION_SETTINGS_PERMISSIONS = [
  'CAN_UPDATE_ALL_SETTINGS',
  'CAN_ACCESS_ALL_TOOLS',
  'CAN_ACCESS_ALL_AGENT_CHAT_CHANNELS',
] as const;

export type ApprovedSettingsPermission =
  (typeof APPLICATION_SETTINGS_PERMISSIONS)[number];

export type ApprovedPermissions = {
  recordsPermissions: {
    allRecords: ApprovedRecordsPermission[];
    objects: {
      objectUniversalIdentifier: string;
      recordsPermissions: ApprovedRecordsPermission[];
    }[];
  };
  settings: ApprovedSettingsPermission[];
  permissionFlagUniversalIdentifiers: string[];
};

export type PermissionsApprovalPayload = {
  approvedVersion: string;
  approvedPermissions: ApprovedPermissions;
};
