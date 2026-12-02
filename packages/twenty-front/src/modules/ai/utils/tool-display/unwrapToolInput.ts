import { z } from 'zod';

import { EXECUTE_TOOL_NAME } from '@/ai/constants/ExecuteToolName';
import { type ToolInput } from '@/ai/types/ToolInput';

const ExecuteToolSchema = z.object({
  toolName: z.string().min(1),
  arguments: z.unknown().optional(),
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
