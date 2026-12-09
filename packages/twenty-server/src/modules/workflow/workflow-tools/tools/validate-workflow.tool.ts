import { z } from 'zod';

import { WorkflowVersionValidationException } from 'src/modules/workflow/workflow-builder/workflow-validation/exceptions/workflow-version-validation.exception';
import { ToolCategory } from 'twenty-shared/ai';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WORKFLOW_TOOL_ACCESS_POLICY } from 'src/modules/workflow/workflow-tools/constants/workflow-tool-access-policy.constant';
import { WorkflowBaseTool } from 'src/modules/workflow/workflow-tools/tools/workflow-base.tool';
import { CoreWorkflowLifecycleWorkspaceService } from 'src/engine/core-modules/workflow/services/core-workflow-lifecycle.workspace-service';

const validateWorkflowSchema = z.object({
  coreWorkflowVersionId: z
    .string()
    .uuid()
    .describe('The core workflow version UUID to validate'),
});

type ValidateWorkflowInput = z.infer<typeof validateWorkflowSchema>;

@DefineTool({
  name: 'validate_workflow',
  category: ToolCategory.WORKFLOW,
  accessPolicy: WORKFLOW_TOOL_ACCESS_POLICY,
  icon: 'IconSettingsAutomation',
  isReadOnly: true,
  description:
    'Check whether a workflow version can be activated, without activating it. Runs the exact check activation runs: graph topology (connections, reachability, branches, loops), per-step configuration, references to other objects, and variable references between steps. Succeeds when the version is ready; otherwise fails with the list of issues to fix. Does not modify the workflow.',
})
export class ValidateWorkflowTool extends WorkflowBaseTool<
  typeof validateWorkflowSchema
> {
  readonly inputSchema = validateWorkflowSchema;

  constructor(
    private readonly coreWorkflowLifecycleService: CoreWorkflowLifecycleWorkspaceService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context: toolContext,
  }: ToolExecuteArgs<typeof validateWorkflowSchema>): Promise<ToolOutput> {
    const context = this.toWorkflowToolContext(toolContext);

    try {
      await this.coreWorkflowLifecycleService.validateCoreWorkflowVersion({
        workspaceId: context.workspaceId,
        coreWorkflowVersionId: parameters.coreWorkflowVersionId,
      });

      return {
        success: true,
        message: 'The workflow version can be activated.',
      };
    } catch (error) {
      if (error instanceof WorkflowVersionValidationException) {
        return {
          success: false,
          error: error.message,
          message: `The workflow version has ${error.issues.length} issue(s) to fix before it can be activated.`,
          result: {
            issues: error.issues.map(({ code, message, stepId }) => ({
              code,
              message,
              stepId,
            })),
          },
        };
      }

      return {
        success: false,
        error: error.message,
        message: `Failed to validate workflow: ${error.message}`,
      };
    }
  }
}
