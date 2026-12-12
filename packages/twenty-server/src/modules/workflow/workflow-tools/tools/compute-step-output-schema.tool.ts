import { isDefined } from 'twenty-shared/utils';
import {
  workflowActionSchema,
  workflowTriggerSchema,
} from 'twenty-shared/workflow';
import { z } from 'zod';

import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import { type WorkflowTrigger } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';
import { ToolCategory } from 'twenty-shared/ai';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WORKFLOW_TOOL_ACCESS_POLICY } from 'src/modules/workflow/workflow-tools/constants/workflow-tool-access-policy.constant';
import { WorkflowBaseTool } from 'src/modules/workflow/workflow-tools/tools/workflow-base.tool';
import { CoreWorkflowVersionListService } from 'src/engine/core-modules/workflow/services/core-workflow-version-list.service';
import { WorkflowSchemaWorkspaceService } from 'src/modules/workflow/workflow-builder/workflow-schema/workflow-schema.workspace-service';

const computeStepOutputSchemaSchema = z.strictObject({
  step: z
    .union([workflowTriggerSchema, workflowActionSchema])
    .describe('The workflow step configuration'),
  coreWorkflowVersionId: z
    .string()
    .uuid()
    .describe('The core workflow version UUID'),
});

@DefineTool({
  name: 'compute_step_output_schema',
  category: ToolCategory.WORKFLOW,
  accessPolicy: WORKFLOW_TOOL_ACCESS_POLICY,
  icon: 'IconSettingsAutomation',
  isReadOnly: true,
  description:
    'Compute the output schema for a workflow step. This determines what data the step produces. The step parameter must be a valid WorkflowTrigger or WorkflowAction with the correct settings structure for its type.',
})
export class ComputeStepOutputSchemaTool extends WorkflowBaseTool<
  typeof computeStepOutputSchemaSchema
> {
  readonly inputSchema = computeStepOutputSchemaSchema;

  constructor(
    private readonly coreWorkflowVersionListService: CoreWorkflowVersionListService,
    private readonly workflowSchemaService: WorkflowSchemaWorkspaceService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context: toolContext,
  }: ToolExecuteArgs<
    typeof computeStepOutputSchemaSchema
  >): Promise<ToolOutput> {
    const context = this.toWorkflowToolContextOrThrow(toolContext);

    try {
      const coreWorkflowVersion =
        await this.coreWorkflowVersionListService.findOneByCoreWorkflowVersionId(
          {
            workspaceId: context.workspaceId,
            callerApplication: undefined,
            coreWorkflowVersionId: parameters.coreWorkflowVersionId,
          },
        );

      if (!isDefined(coreWorkflowVersion)) {
        return {
          success: false,
          message: `Workflow version ${parameters.coreWorkflowVersionId} not found`,
          error: `Workflow version ${parameters.coreWorkflowVersionId} not found`,
        };
      }

      const outputSchema =
        await this.workflowSchemaService.computeStepOutputSchema({
          step: parameters.step as WorkflowTrigger | WorkflowAction,
          workspaceId: context.workspaceId,
          workflowVersionContent: {
            trigger: coreWorkflowVersion.trigger,
            steps: coreWorkflowVersion.steps,
          },
        });

      return {
        success: true,
        message: 'Computed the step output schema',
        result: outputSchema,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: `Failed to compute step output schema: ${error.message}`,
      };
    }
  }
}
