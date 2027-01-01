import { ItemPermissionFlag } from 'twenty-shared/constants';
import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { CoreWorkflowRunAccessWorkspaceService } from 'src/engine/core-modules/workflow/services/core-workflow-run-access.workspace-service';
import { withAgentsAdmitted } from 'src/engine/guards/access-policy/utils/with-agents-admitted.util';
import { WORKFLOW_VERSION_STEP_AUTH_PRINCIPALS } from 'src/engine/core-modules/workflow/constants/workflow-version-step-auth-principals.constant';
import { classifyWorkspaceAuthContext } from 'src/engine/guards/utils/classify-workspace-auth-context.util';
import { isAuthPrincipalVariantAccepted } from 'src/engine/guards/utils/is-auth-principal-variant-accepted.util';
import {
  WorkflowVersionStepException,
  WorkflowVersionStepExceptionCode,
} from 'src/modules/workflow/common/exceptions/workflow-version-step.exception';
import { WorkflowRunStatus } from 'src/modules/workflow/common/standard-objects/workflow-run.workspace-entity';
import { WorkflowRunWorkspaceService } from 'src/modules/workflow/workflow-runner/workflow-run/workflow-run.workspace-service';
import { isWorkflowRunNotFoundError } from 'src/modules/workflow/workflow-runner/utils/is-workflow-run-not-found-error.util';
import { WorkflowRunnerWorkspaceService } from 'src/modules/workflow/workflow-runner/workspace-services/workflow-runner.workspace-service';
import { WORKFLOW_TOOL_AUTH_PRINCIPALS } from 'src/modules/workflow/workflow-tools/constants/workflow-tool-auth-principals.constant';
import { WorkflowBaseTool } from 'src/modules/workflow/workflow-tools/tools/workflow-base.tool';
import { type WorkflowToolContext } from 'src/modules/workflow/workflow-tools/types/workflow-tool-context.type';
import { buildWorkflowRunNotFoundOutput } from 'src/modules/workflow/workflow-tools/utils/build-workflow-run-not-found-output.util';

const WORKFLOW_RUN_ACTIONS = ['STOP', 'RETRY', 'SUBMIT_FORM'] as const;

const updateWorkflowRunSchema = z
  .strictObject({
    workflowRunId: z
      .uuid()
      .describe('The UUID of the workflow run, from list_workflow_runs'),
    action: z
      .enum(WORKFLOW_RUN_ACTIONS)
      .describe(
        'STOP an ENQUEUED or RUNNING run; RETRY a FAILED run from its failed steps; SUBMIT_FORM answers the FORM step the run waits on, then resumes it',
      ),
    stepId: z
      .uuid()
      .optional()
      .describe(
        'SUBMIT_FORM only: the id of the FORM step that is PENDING in that run, as get_workflow_run lists it',
      ),
    response: z
      .record(z.string(), z.unknown())
      .optional()
      .describe(
        'SUBMIT_FORM only: the form values keyed by the field name of the form step settings.input. A RECORD field takes { "id": "<record id>" }.',
      ),
  })
  .refine(
    ({ action, stepId, response }) =>
      action === 'SUBMIT_FORM'
        ? isDefined(stepId) && isDefined(response)
        : !isDefined(stepId) && !isDefined(response),
    'SUBMIT_FORM takes stepId and response; STOP and RETRY take neither',
  );

type UpdateWorkflowRunInput = z.infer<typeof updateWorkflowRunSchema>;

const STOPPABLE_STATUSES: WorkflowRunStatus[] = [
  WorkflowRunStatus.ENQUEUED,
  WorkflowRunStatus.RUNNING,
];

const STOPPED_STATUSES: WorkflowRunStatus[] = [
  WorkflowRunStatus.STOPPING,
  WorkflowRunStatus.STOPPED,
];

const buildRunNotChangedOutput = ({
  workflowRunId,
  status,
  verb,
  allowedStatuses,
}: {
  workflowRunId: string;
  status: WorkflowRunStatus;
  verb: string;
  allowedStatuses: string;
}): ToolOutput => ({
  success: false,
  error: `Workflow run is ${status}`,
  message: `Workflow run ${workflowRunId} was not ${verb}: it is ${status}, and only ${allowedStatuses} can be ${verb}`,
});

// a form is answered on behalf of a person, as in WorkflowVersionStepResolver.submitFormStep
const canSubmitForms = (authContext: WorkspaceAuthContext): boolean => {
  const authPrincipalVariant = classifyWorkspaceAuthContext(authContext);

  return (
    isDefined(authPrincipalVariant) &&
    isAuthPrincipalVariantAccepted({
      authPrincipalGuardConfig: withAgentsAdmitted(
        WORKFLOW_VERSION_STEP_AUTH_PRINCIPALS,
      ),
      authPrincipalVariant,
    })
  );
};

@DefineTool({
  name: 'update_workflow_run',
  category: ToolCategory.WORKFLOW,
  accessPolicy: {
    authPrincipals: WORKFLOW_TOOL_AUTH_PRINCIPALS,
    requiredPermissionFlags: [ItemPermissionFlag.WORKFLOW_RUN],
    acceptsPermissionOnOneItem: true,
  },
  icon: 'IconSettingsAutomation',
  isDestructive: true,
  isOpenWorld: true,
  description: `Act on a workflow run, then follow it with get_workflow_run.

- STOP: stop an ENQUEUED or RUNNING run. Steps already done are not undone; a run with a step in progress first goes STOPPING, then STOPPED once that step ends. To stop future runs, deactivate the workflow with update_workflow instead.
- RETRY: rerun a FAILED run from its failed steps, keeping the output of the steps that succeeded. It runs the version the run started from: after fixing the workflow, start a new run with run_workflow instead.
- SUBMIT_FORM: answer the FORM step the run waits on, as the user filling the form would, then resume the run. A form can be answered once, and only by a caller acting for a workspace member.

RETRY and SUBMIT_FORM run the next steps with real side effects (records, emails, HTTP requests), so confirm with the user first.`,
})
export class UpdateWorkflowRunTool extends WorkflowBaseTool<
  typeof updateWorkflowRunSchema
> {
  readonly inputSchema = updateWorkflowRunSchema;

  constructor(
    private readonly coreWorkflowRunAccessWorkspaceService: CoreWorkflowRunAccessWorkspaceService,
    private readonly workflowRunWorkspaceService: WorkflowRunWorkspaceService,
    private readonly workflowRunnerWorkspaceService: WorkflowRunnerWorkspaceService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context: toolContext,
  }: ToolExecuteArgs<typeof updateWorkflowRunSchema>): Promise<ToolOutput> {
    const context = this.toWorkflowToolContextOrThrow(toolContext);
    const { workflowRunId, action } = parameters;

    if (action === 'SUBMIT_FORM' && !canSubmitForms(context.authContext)) {
      return {
        success: false,
        error: 'Only a caller acting for a workspace member can submit a form',
        message:
          'Failed to submit the form: only a caller acting for a workspace member can answer a form step',
      };
    }

    try {
      await this.coreWorkflowRunAccessWorkspaceService.assertWorkflowRunIsRunnableOrThrow(
        {
          workspaceId: context.workspaceId,
          workflowRunId,
          authContext: context.authContext,
        },
      );

      switch (action) {
        case 'STOP':
          return await this.stop({ context, workflowRunId });
        case 'RETRY':
          return await this.retry({ context, workflowRunId });
        case 'SUBMIT_FORM':
          return await this.submitForm({ context, parameters });
      }
    } catch (error) {
      if (isWorkflowRunNotFoundError(error)) {
        return buildWorkflowRunNotFoundOutput(workflowRunId);
      }

      return {
        success: false,
        error: error.message,
        message: `Failed to ${action.toLowerCase().replace('_', ' ')} workflow run: ${error.message}`,
      };
    }
  }

  private async stop({
    context,
    workflowRunId,
  }: {
    context: WorkflowToolContext;
    workflowRunId: string;
  }): Promise<ToolOutput> {
    const workflowRun =
      await this.workflowRunWorkspaceService.getWorkflowRunOrFail({
        workflowRunId,
        workspaceId: context.workspaceId,
      });

    const notStoppedOutput = (status: WorkflowRunStatus) =>
      buildRunNotChangedOutput({
        workflowRunId,
        status,
        verb: 'stopped',
        allowedStatuses: 'ENQUEUED or RUNNING runs',
      });

    // the runner answers a run that already ended with its unchanged status, which reads like a stop once STOPPED
    if (!STOPPABLE_STATUSES.includes(workflowRun.status)) {
      return notStoppedOutput(workflowRun.status);
    }

    const { status } =
      await this.workflowRunnerWorkspaceService.stopWorkflowRun(
        context.workspaceId,
        workflowRunId,
      );

    // the run can end between the read and the stop lock
    if (!STOPPED_STATUSES.includes(status)) {
      return notStoppedOutput(status);
    }

    return {
      success: true,
      message: `Workflow run ${workflowRunId} is ${status}`,
      result: { workflowRunId, status },
    };
  }

  private async retry({
    context,
    workflowRunId,
  }: {
    context: WorkflowToolContext;
    workflowRunId: string;
  }): Promise<ToolOutput> {
    const workflowRun =
      await this.workflowRunWorkspaceService.getWorkflowRunOrFail({
        workflowRunId,
        workspaceId: context.workspaceId,
      });

    const notRetriedOutput = (status: WorkflowRunStatus) =>
      buildRunNotChangedOutput({
        workflowRunId,
        status,
        verb: 'retried',
        allowedStatuses: 'a FAILED run with steps left to run',
      });

    // the runner answers a run that is not FAILED with its unchanged status, which reads like a retry once RUNNING
    if (workflowRun.status !== WorkflowRunStatus.FAILED) {
      return notRetriedOutput(workflowRun.status);
    }

    const { status } =
      await this.workflowRunnerWorkspaceService.retryWorkflowRun(
        context.workspaceId,
        workflowRunId,
      );

    if (status !== WorkflowRunStatus.RUNNING) {
      return notRetriedOutput(status);
    }

    return {
      success: true,
      message: `Workflow run ${workflowRunId} is running again. Call get_workflow_run with this id to follow it.`,
      result: { workflowRunId, status },
    };
  }

  private async submitForm({
    context,
    parameters: { workflowRunId, stepId, response },
  }: {
    context: WorkflowToolContext;
    parameters: Pick<
      UpdateWorkflowRunInput,
      'workflowRunId' | 'stepId' | 'response'
    >;
  }): Promise<ToolOutput> {
    if (!isDefined(stepId) || !isDefined(response)) {
      throw new WorkflowVersionStepException(
        'SUBMIT_FORM takes stepId and response',
        WorkflowVersionStepExceptionCode.INVALID_REQUEST,
      );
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
  }
}
