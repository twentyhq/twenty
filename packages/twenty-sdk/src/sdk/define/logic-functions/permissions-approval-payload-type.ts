import { type PermissionsApprovalPayload } from 'twenty-shared/application';

export type {
  ApprovedPermissions,
  ApprovedRecordsPermission,
  ApprovedSettingsPermission,
  PermissionsApprovalPayload,
} from 'twenty-shared/application';

export type PermissionsApprovalHandler = (
  payload: PermissionsApprovalPayload,
) => any | Promise<any>;
