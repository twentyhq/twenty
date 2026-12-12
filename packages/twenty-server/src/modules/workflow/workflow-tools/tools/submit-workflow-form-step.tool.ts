import { z } from 'zod';
import { ToolCategory } from 'twenty-shared/ai';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WORKFLOW_VERSION_STEP_ACCESS_POLICY } from 'src/engine/core-modules/workflow/constants/workflow-version-step-access-policy.constant';
import { WorkflowRunWorkspaceService } from 'src/modules/workflow/workflow-runner/workflow-run/workflow-run.workspace-service';
import { WorkflowRunnerWorkspaceService } from 'src/modules/workflow/workflow-runner/workspace-services/workflow-runner.workspace-service';
import { WorkflowBaseTool } from 'src/modules/workflow/workflow-tools/tools/workflow-base.tool';
import { buildWorkflowRunNotFoundOutput } from 'src/modules/workflow/workflow-tools/utils/build-workflow-run-not-found-output.util';

const submitWorkflowFormStepSchema = z.strictObject({
  workflowRunId: z
    .uuid()
    .describe('The UUID of the workflow run waiting on the form'),
  stepId: z
    .uuid()
    .describe(
      'The id of the FORM step that is PENDING in that run, as get_workflow_run lists it',
    ),
  response: z
    .record(z.string(), z.unknown())
    .describe(
      'The form values keyed by the field name of the form step settings.input. A RECORD field takes { "id": "<record id>" }.',
    ),
});

@DefineTool({
  name: 'submit_workflow_form_step',
  category: ToolCategory.WORKFLOW,
  // a form is answered on behalf of a person, as in WorkflowVersionStepResolver.submitFormStep
  accessPolicy: WORKFLOW_VERSION_STEP_ACCESS_POLICY,
  icon: 'IconSettingsAutomation',
  isDestructive: true,
  isOpenWorld: true,
  description:
    'Answer the FORM step a workflow run is waiting on, as the user filling the form would, then resume the run. The next steps run with real side effects, so confirm the values with the user first. A form can be answered once.',
})
export class SubmitWorkflowFormStepTool extends WorkflowBaseTool<
  typeof submitWorkflowFormStepSchema
> {
  readonly inputSchema = submitWorkflowFormStepSchema;

  constructor(
    private readonly workflowRunWorkspaceService: WorkflowRunWorkspaceService,
    private readonly workflowRunnerWorkspaceService: WorkflowRunnerWorkspaceService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context: toolContext,
  }: ToolExecuteArgs<
    typeof submitWorkflowFormStepSchema
  >): Promise<ToolOutput> {
    const context = this.toWorkflowToolContextOrThrow(toolContext);
    const { workflowRunId, stepId, response } = parameters;

    try {
      if (
        !(await this.workflowRunWorkspaceService.isWorkflowRunReadableByRequester(
          {
            workflowRunId,
            authContext: context.authContext,
          },
        ))
      ) {
        return buildWorkflowRunNotFoundOutput(workflowRunId);
      }

      await this.workflowRunnerWorkspaceService.submitFormStep({
        workspaceId: context.workspaceId,
        workflowRunId,
        stepId,
        response,
      });

      return {
        success: true,
        message: `Submitted form step ${stepId}; workflow run ${workflowRunId} resumed. Call get_workflow_run with this id to follow it.`,
        result: { workflowRunId, stepId },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: `Failed to submit workflow form step: ${error.message}`,
      };
    }
  }
}
