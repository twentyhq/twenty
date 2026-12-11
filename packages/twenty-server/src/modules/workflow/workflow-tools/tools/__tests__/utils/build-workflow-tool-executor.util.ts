import { type z } from 'zod';

import { type BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type ToolInputSchema } from 'src/engine/core-modules/tool-provider/types/tool-input-schema.type';

export const buildWorkflowToolExecutor = <
  TInputSchema extends ToolInputSchema,
>({
  tool,
  context,
}: {
  tool: BaseTool<TInputSchema>;
  context: Pick<ToolContext, 'workspaceId' | 'authContext' | 'userWorkspaceId'>;
}) => ({
  // Inputs are typed loosely: tests pass domain types the zod schemas only approximate
  execute: (input: object) =>
    tool.execute({
      input: input as z.infer<TInputSchema>,
      context: context as ToolContext,
    }),
});
