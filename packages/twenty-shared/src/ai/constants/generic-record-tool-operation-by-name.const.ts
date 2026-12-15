import { type DatabaseCrudOperation } from '@/ai/constants/database-crud-operation.const';

export const GENERIC_RECORD_TOOL_OPERATION_BY_NAME = {
  find_records: 'find_many',
  group_records: 'group_by',
  create_records: 'create_many',
  update_record: 'update_one',
  update_records: 'update_many',
  upsert_records: 'upsert_many',
  delete_records: 'delete_many',
  restore_records: 'restore_many',
  destroy_records: 'destroy_many',
  merge_records: 'merge_many',
} as const satisfies Record<string, DatabaseCrudOperation>;

export type GenericRecordToolName =
  keyof typeof GENERIC_RECORD_TOOL_OPERATION_BY_NAME;
