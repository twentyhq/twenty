import { type ToolExecutionContext } from 'src/engine/core-modules/tool/types/tool-execution-context.type';
import { type ToolInput } from 'src/engine/core-modules/tool/types/tool-input.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { type Tool } from 'src/engine/core-modules/tool/types/tool.type';

export type EmailWorkflowStepTool = Tool & {
  executeWorkflowStep(
    input: ToolInput,
    context: ToolExecutionContext,
  ): Promise<ToolOutput>;
};
