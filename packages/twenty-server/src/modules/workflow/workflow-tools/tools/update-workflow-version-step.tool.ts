import { workflowActionSchema } from 'twenty-shared/workflow';
import { z } from 'zod';

import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import { assertIfElseStepsEndWithElseBranchOrThrow } from 'src/modules/workflow/workflow-tools/utils/assert-if-else-steps-end-with-else-branch-or-throw.util';
import { ToolCategory } from 'twenty-shared/ai';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WORKFLOW_TOOL_ACCESS_POLICY } from 'src/modules/workflow/workflow-tools/constants/workflow-tool-access-policy.constant';
import { WorkflowBaseTool } from 'src/modules/workflow/workflow-tools/tools/workflow-base.tool';
import { CoreWorkflowVersionMutationWorkspaceService } from 'src/engine/core-modules/workflow/services/core-workflow-version-mutation.workspace-service';

const updateWorkflowVersionStepSchema = z.strictObject({
  coreWorkflowVersionId: z
    .string()
    .uuid()
    .describe('The core workflow version UUID containing the step'),
  step: z
    .union([workflowActionSchema])
    .describe('The updated step configuration'),
});

@DefineTool({
  name: 'update_workflow_version_step',
  category: ToolCategory.WORKFLOW,
  accessPolicy: WORKFLOW_TOOL_ACCESS_POLICY,
  icon: 'IconSettingsAutomation',
  isDestructive: true,
  description:
    'Update an existing step in a workflow version. This modifies the step configuration. For a CODE step, write its TypeScript source in settings.input.code: it must export `main` as an async arrow function, `export const main = async (params: { ... }) => { ... }`, whose params receive settings.input.logicFunctionInput. Call validate_workflow once after your edits are done, not after every change.',
})
export class UpdateWorkflowVersionStepTool extends WorkflowBaseTool<
  typeof updateWorkflowVersionStepSchema
> {
  readonly inputSchema = updateWorkflowVersionStepSchema;

  constructor(
    private readonly coreWorkflowVersionMutationService: CoreWorkflowVersionMutationWorkspaceService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context: toolContext,
  }: ToolExecuteArgs<
    typeof updateWorkflowVersionStepSchema
  >): Promise<ToolOutput> {
    const context = this.toWorkflowToolContextOrThrow(toolContext);

    try {
      const step = parameters.step as WorkflowAction;

      assertIfElseStepsEndWithElseBranchOrThrow([step]);

      const updatedStep =
        await this.coreWorkflowVersionMutationService.updateStep({
          workspaceId: context.workspaceId,
          coreWorkflowVersionId: parameters.coreWorkflowVersionId,
          step,
        });

      return {
        success: true,
        message: `Updated step ${updatedStep.id}`,
        result: updatedStep,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: `Failed to update workflow version step: ${error.message}`,
      };
    }
  }
}
