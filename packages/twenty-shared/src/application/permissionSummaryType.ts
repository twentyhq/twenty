import { type RoleManifest } from '@/application/roleManifestType';
import { type RoleRecordsPermissionsManifest } from '@/application/roleManifestType';

export type PermissionSummaryRole = Partial<
  Pick<
    RoleManifest,
    | 'canUpdateAllSettings'
    | 'canAccessAllTools'
    | 'canAccessAllAgentChatChannels'
    | 'permissionFlagUniversalIdentifiers'
  >
> & {
  recordsPermissions: RoleRecordsPermissionsManifest;
};

export type PermissionSummaryRecordAccess = {
  canRead: boolean;
  canWrite: boolean;
  canDelete: boolean;
};

export type PermissionSummarySetting =
  | 'canUpdateAllSettings'
  | 'canAccessAllTools'
  | 'canAccessAllAgentChatChannels';

export type PermissionSummaryEntry =
  | { type: 'allRecords'; access: PermissionSummaryRecordAccess }
  | {
      type: 'objects';
      access: PermissionSummaryRecordAccess;
      objectUniversalIdentifiers: string[];
    }
  | { type: 'setting'; setting: PermissionSummarySetting }
  | { type: 'permissionFlag'; permissionFlagUniversalIdentifier: string };
