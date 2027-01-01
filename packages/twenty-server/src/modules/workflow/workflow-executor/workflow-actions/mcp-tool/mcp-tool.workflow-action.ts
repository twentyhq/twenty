import { Injectable } from '@nestjs/common';

import { resolveInput } from 'twenty-shared/utils';

import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/interfaces/workflow-action.interface';

import {
  WorkflowStepExecutorException,
  WorkflowStepExecutorExceptionCode,
} from 'src/modules/workflow/workflow-executor/exceptions/workflow-step-executor.exception';
import { WorkflowExecutionContextService } from 'src/modules/workflow/workflow-executor/services/workflow-execution-context.service';
import { type WorkflowActionInput } from 'src/modules/workflow/workflow-executor/types/workflow-action-input.type';
import { type WorkflowActionOutput } from 'src/modules/workflow/workflow-executor/types/workflow-action-output.type';
import { getUserFromAuthContext } from 'src/engine/core-modules/auth/utils/get-user-from-auth-context.util';
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';
import { McpToolCallService } from 'src/modules/workflow/workflow-executor/workflow-actions/mcp-tool/services/mcp-tool-call.service';
import { type WorkflowMcpToolAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

@Injectable()
export class McpToolWorkflowAction implements WorkflowAction<WorkflowMcpToolAction> {
  constructor(
    private readonly mcpToolCallService: McpToolCallService,
    private readonly workflowExecutionContextService: WorkflowExecutionContextService,
    private readonly applicationAccessService: ApplicationAccessService,
  ) {}

  async execute({
    step,
    context,
    runInfo,
  }: WorkflowActionInput<WorkflowMcpToolAction>): Promise<WorkflowActionOutput> {
    const { mcpServerId, toolName, toolInput } = step.settings.input;
    const { workspaceId } = runInfo;

    const lookup = await this.mcpToolCallService.findServerTool({
      workspaceId,
      mcpServerId,
      toolName,
    });

    if (lookup.status !== 'found') {
      throw new WorkflowStepExecutorException(
        lookup.message,
        WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
      );
    }

    const { mcpServer, tool } = lookup;

    const { authContext, application } =
      await this.workflowExecutionContextService.getExecutionContext(runInfo);

    await this.applicationAccessService.assertApplicationsAreReachableOrThrow({
      authContext,
      callingApplication: application,
      operation: 'trigger',
      applicationIds: [mcpServer.applicationId],
    });

    const callResult = await this.mcpToolCallService.callTool({
      mcpServer,
      tool,
      toolArguments: resolveInput(toolInput, context),
      userWorkspaceId: getUserFromAuthContext(authContext).userWorkspaceId,
    });

    switch (callResult.status) {
      case 'invalid_arguments':
        throw new WorkflowStepExecutorException(
          callResult.message,
          WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
        );
      case 'failed':
        return { error: callResult.error };
      case 'succeeded':
        return { result: callResult.result };
    }
  }
}
