import { type DatabaseCrudOperation } from 'src/engine/core-modules/tool-provider/constants/database-crud-operation.const';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

export type GenericRecordToolCall =
  | {
      isValid: true;
      objectName: string;
      operation: DatabaseCrudOperation;
      args: Record<string, unknown>;
    }
  | { isValid: false; output: ToolOutput };
