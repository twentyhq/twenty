import { EXECUTE_TOOL_TOOL_NAME } from 'twenty-shared/ai';
import { z } from 'zod';

import { type ToolInput } from '@/ai/types/ToolInput';

const ExecuteToolSchema = z.object({
  toolName: z.string().min(1),
  arguments: z.unknown().optional(),
});

const NestedExecuteToolSchema = z.object({
  arguments: ExecuteToolSchema,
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

  if (normalizedToolName !== EXECUTE_TOOL_TOOL_NAME) {
    return { toolInput: input, toolName: normalizedToolName };
  }

  const parsed = ExecuteToolSchema.safeParse(input);

  if (parsed.success) {
    return {
      toolInput: parsed.data.arguments,
      toolName: parsed.data.toolName,
    };
  }

  const parsedNested = NestedExecuteToolSchema.safeParse(input);

  if (!parsedNested.success) {
    return { toolInput: input, toolName: normalizedToolName };
  }

  return {
    toolInput: parsedNested.data.arguments.arguments,
    toolName: parsedNested.data.arguments.toolName,
  };
};
