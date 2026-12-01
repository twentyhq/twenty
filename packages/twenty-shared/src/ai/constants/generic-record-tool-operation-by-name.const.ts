import { type DatabaseCrudOperation } from '@/ai/constants/database-crud-operation.const';

// Record tools that take the object as an argument, shared by the AI chat and MCP
export const GENERIC_RECORD_TOOL_OPERATION_BY_NAME = {
  find_records: 'find_many',
  group_records: 'group_by',
  create_records: 'create_many',
  update_record: 'update_one',
  update_records: 'update_many',
  upsert_records: 'upsert_many',
  delete_records: 'delete_many',
  merge_records: 'merge_many',
} as const satisfies Record<string, DatabaseCrudOperation>;

export type GenericRecordToolName =
  keyof typeof GENERIC_RECORD_TOOL_OPERATION_BY_NAME;
