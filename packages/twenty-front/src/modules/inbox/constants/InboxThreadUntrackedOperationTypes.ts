import { type ObjectRecordOperation } from '@/object-record/types/ObjectRecordOperation';

// Operations that say neither which threads they touched nor what is left
export const INBOX_THREAD_UNTRACKED_OPERATION_TYPES: ObjectRecordOperation['type'][] =
  ['create-many', 'merge-records', 'destroy-one', 'destroy-many'];
