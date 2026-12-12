type ObjectMetadataId = string;

export type RoleRecordsPermissions = {
  canReadAllRecords: boolean;
  canUpdateAllRecords: boolean;
  canSoftDeleteAllRecords: boolean;
  canDestroyAllRecords: boolean;
  objects: Partial<Record<ObjectMetadataId, ObjectRecordsPermissions>>;
  rowLevelPredicateFieldsNotWritableOnCreate?: Partial<
    Record<ObjectMetadataId, string[]>
  >;
};
import { type ObjectRecordsPermissions } from 'twenty-shared/types';
