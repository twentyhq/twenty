import { GENERIC_RECORD_TOOL_OPERATION_BY_NAME } from 'twenty-shared/ai';
import { z } from 'zod';

import { EXECUTE_TOOL_NAME } from '@/ai/constants/ExecuteToolName';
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
  const normalizedToolName = toolName.replace(/^functions\./, '');

  if (isGenericRecordToolName(normalizedToolName)) {
    const parsed = GenericRecordToolInputSchema.safeParse(input);

    if (!parsed.success) {
      return { toolInput: input, toolName: normalizedToolName };
    }

    return {
      toolInput: input,
      toolName: `${GENERIC_RECORD_TOOL_OPERATION_BY_NAME[normalizedToolName]}_${parsed.data.objectName}`,
    };
  }

  if (normalizedToolName !== EXECUTE_TOOL_NAME) {
    return { toolInput: input, toolName: normalizedToolName };
  }

  const parsed = ExecuteToolSchema.safeParse(input);

  if (!parsed.success) {
    return { toolInput: input, toolName: normalizedToolName };
  }

  return {
    toolInput: parsed.data.arguments as ToolInput,
    toolName: parsed.data.toolName,
  };
};
