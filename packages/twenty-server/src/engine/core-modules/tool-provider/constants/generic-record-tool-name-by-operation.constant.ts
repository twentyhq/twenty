import {
  type DatabaseCrudOperation,
  GENERIC_RECORD_TOOL_OPERATION_BY_NAME,
  type GenericRecordToolName,
} from 'twenty-shared/ai';

// update_one keeps its flat record shape, so update_record cannot stand in for it
export const GENERIC_RECORD_TOOL_NAME_BY_OPERATION: Partial<
  Record<DatabaseCrudOperation, GenericRecordToolName>
> = Object.fromEntries(
  Object.entries(GENERIC_RECORD_TOOL_OPERATION_BY_NAME)
    .filter(([, operation]) => operation !== 'update_one')
    .map(([toolName, operation]) => [operation, toolName]),
);
