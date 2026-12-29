import { type FieldPermissionAction } from '@/application/fieldPermissionActionType';
import { type RecordsPermissionAction } from '@/application/recordsPermissionActionType';

export type RoleGrant =
  | {
      type: 'ALL_OBJECT_RECORDS';
      action: RecordsPermissionAction;
    }
  | {
      type: 'ALL_SETTINGS';
    }
  | {
      type: 'ALL_TOOLS';
    }
  | {
      type: 'ALL_APPLICATIONS';
    }
  | {
      type: 'ALL_INBOX_CHANNELS';
    }
  | {
      type: 'APPLICATION';
      applicationUniversalIdentifier: string;
      action: 'canAccessApplication' | 'canAccessAllPermissionFlags';
    }
  | {
      type: 'PERMISSION_FLAG';
      permissionFlagUniversalIdentifier: string;
    }
  | {
      type: 'OBJECT_RECORDS';
      objectUniversalIdentifier: string;
      action: RecordsPermissionAction;
    }
  | {
      type: 'FIELD_VALUE';
      objectUniversalIdentifier: string;
      fieldUniversalIdentifier: string;
      action: FieldPermissionAction;
    }
  | {
      type: 'ROW_LEVEL_RESTRICTION';
      objectUniversalIdentifier: string;
      restrictionSignature: string[];
    };
