import {
  GENERIC_RECORD_TOOL_OPERATION_BY_NAME,
  type GenericRecordToolName,
} from 'twenty-shared/ai';

export const isGenericRecordToolName = (
  toolName: string,
): toolName is GenericRecordToolName =>
  Object.hasOwn(GENERIC_RECORD_TOOL_OPERATION_BY_NAME, toolName);
