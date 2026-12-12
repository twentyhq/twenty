import { type DatabaseCrudOperation } from 'twenty-shared/ai';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

export type GenericRecordToolCall =
  | {
      isValid: true;
      objectName: string;
      operation: DatabaseCrudOperation;
      args: Record<string, unknown>;
    }
  | { isValid: false; output: ToolOutput };
