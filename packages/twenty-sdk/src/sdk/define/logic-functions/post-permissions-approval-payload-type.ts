export type ApprovedRecordsPermission =
  | 'CAN_READ_ALL_RECORDS'
  | 'CAN_CREATE_ALL_RECORDS'
  | 'CAN_UPDATE_ALL_RECORDS'
  | 'CAN_SOFT_DELETE_ALL_RECORDS'
  | 'CAN_DESTROY_ALL_RECORDS';

export type ApprovedSettingsPermission =
  | 'CAN_UPDATE_ALL_SETTINGS'
  | 'CAN_ACCESS_ALL_TOOLS'
  | 'CAN_ACCESS_ALL_AGENT_CHAT_CHANNELS';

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

export type PostPermissionsApprovalPayload = {
  approvedVersion: string;
  approvedPermissions: ApprovedPermissions;
};

export type PostPermissionsApprovalHandler = (
  payload: PostPermissionsApprovalPayload,
) => any | Promise<any>;
