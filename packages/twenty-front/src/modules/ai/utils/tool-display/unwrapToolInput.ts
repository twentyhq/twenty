import {
  GENERIC_RECORD_TOOL_OPERATION_BY_NAME,
  type GenericRecordToolName,
} from 'twenty-shared/ai';
import { z } from 'zod';

import { type ToolInput } from '@/ai/types/ToolInput';

const ExecuteToolSchema = z.object({
  toolName: z.string().min(1),
  arguments: z.unknown().optional(),
});

const GenericRecordToolInputSchema = z.object({
  objectName: z.string().min(1),
});

const isGenericRecordToolName = (
  toolName: string,
): toolName is GenericRecordToolName =>
  Object.hasOwn(GENERIC_RECORD_TOOL_OPERATION_BY_NAME, toolName);

export const unwrapToolInput = ({
  input,
  toolName,
}: {
  input: ToolInput;
  toolName: string;
}): {
  toolInput: ToolInput;
  toolName: string;
} => {
  // a generic record tool is shown as the per-object operation it runs, e.g. find_many_people
  if (isGenericRecordToolName(toolName)) {
    const parsed = GenericRecordToolInputSchema.safeParse(input);

    return parsed.success
      ? {
          toolInput: input,
          toolName: `${GENERIC_RECORD_TOOL_OPERATION_BY_NAME[toolName]}_${parsed.data.objectName}`,
        }
      : { toolInput: input, toolName };
  }

  if (toolName !== 'execute_tool') {
    return { toolInput: input, toolName };
  }

  const parsed = ExecuteToolSchema.safeParse(input);

  if (!parsed.success) {
    return { toolInput: input, toolName };
  }

  return {
    toolInput: parsed.data.arguments as ToolInput,
    toolName: parsed.data.toolName,
  };
};
