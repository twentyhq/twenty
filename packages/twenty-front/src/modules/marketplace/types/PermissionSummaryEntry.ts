import { type PermissionSummaryRecordAccess } from '@/marketplace/types/PermissionSummaryRecordAccess';
import { type PermissionSummarySetting } from '@/marketplace/types/PermissionSummarySetting';

export type PermissionSummaryEntry =
  | { type: 'allRecords'; access: PermissionSummaryRecordAccess }
  | {
      type: 'objects';
      access: PermissionSummaryRecordAccess;
      objectUniversalIdentifiers: string[];
    }
  | { type: 'setting'; setting: PermissionSummarySetting }
  | { type: 'permissionFlag'; permissionFlagUniversalIdentifier: string };
