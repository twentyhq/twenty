import { GENERIC_RECORD_TOOL_OPERATION_BY_NAME } from 'twenty-shared/ai';
import { z } from 'zod';

import { type ToolInput } from '@/ai/types/ToolInput';
import { isGenericRecordToolName } from '@/ai/utils/tool-display/isGenericRecordToolName';

const ExecuteToolSchema = z.object({
  toolName: z.string().min(1),
  arguments: z.unknown().optional(),
});

const GenericRecordToolInputSchema = z.object({
  objectName: z.string().min(1),
});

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
  if (isGenericRecordToolName(toolName)) {
    const parsed = GenericRecordToolInputSchema.safeParse(input);

    if (!parsed.success) {
      return { toolInput: input, toolName };
    }

    return {
      toolInput: input,
      toolName: `${GENERIC_RECORD_TOOL_OPERATION_BY_NAME[toolName]}_${parsed.data.objectName}`,
    };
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
