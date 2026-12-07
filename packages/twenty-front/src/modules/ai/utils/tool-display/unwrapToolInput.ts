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
  if (toolName !== 'execute_tool') {
    return { toolInput: input, toolName };
  }

  const parsed = ExecuteToolSchema.safeParse(input);

  if (parsed.success) {
    return {
      toolInput: parsed.data.arguments as ToolInput,
      toolName: parsed.data.toolName,
    };
  }

  const parsedNested = NestedExecuteToolSchema.safeParse(input);

  if (!parsedNested.success) {
    return { toolInput: input, toolName };
  }

  return {
    toolInput: parsedNested.data.arguments.arguments as ToolInput,
    toolName: parsedNested.data.arguments.toolName,
  };
};
