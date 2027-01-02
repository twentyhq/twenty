import { Injectable } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { isDefined, isValidUuid, resolveInput } from 'twenty-shared/utils';

import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/interfaces/workflow-action.interface';

import { AgentCallerConversationService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-caller-conversation.service';
import {
  WorkflowStepExecutorException,
  WorkflowStepExecutorExceptionCode,
} from 'src/modules/workflow/workflow-executor/exceptions/workflow-step-executor.exception';
import { WorkflowExecutionContextService } from 'src/modules/workflow/workflow-executor/services/workflow-execution-context.service';
import { WorkflowRunInboxSenderWorkspaceService } from 'src/modules/workflow/workflow-executor/services/workflow-run-inbox-sender.workspace-service';
import { type WorkflowActionInput } from 'src/modules/workflow/workflow-executor/types/workflow-action-input.type';
import { type WorkflowSendChatMessageAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import { type WorkflowActionOutput } from 'src/modules/workflow/workflow-executor/types/workflow-action-output.type';
import { buildStepExecutionKey } from 'src/modules/workflow/workflow-executor/utils/build-step-execution-key.util';
import { resolveConversationThreadKey } from 'src/modules/workflow/workflow-executor/utils/resolve-conversation-thread-key.util';
import { WorkflowStepWaitWorkspaceService } from 'src/modules/workflow/workflow-wait/services/workflow-step-wait.workspace-service';

@Injectable()
export class SendChatMessageWorkflowAction implements WorkflowAction<WorkflowSendChatMessageAction> {
  constructor(
    private readonly agentCallerConversationService: AgentCallerConversationService,
    private readonly workflowRunInboxSenderService: WorkflowRunInboxSenderWorkspaceService,
    private readonly workflowStepWaitWorkspaceService: WorkflowStepWaitWorkspaceService,
    private readonly workflowExecutionContextService: WorkflowExecutionContextService,
  ) {}

  async execute({
    step,
    steps,
    context,
    runInfo,
  }: WorkflowActionInput<WorkflowSendChatMessageAction>): Promise<WorkflowActionOutput> {
    const {
      workspaceMemberId,
      assigneeWorkspaceMemberId,
      title,
      text,
      toolCall,
      conversation,
    } = resolveInput(
      step.settings.input,
      context,
    ) as WorkflowSendChatMessageAction['settings']['input'];

    if (!isValidUuid(workspaceMemberId)) {
      throw new WorkflowStepExecutorException(
        'Recipient must be a workspace member',
        WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
      );
    }

    if (
      isNonEmptyString(assigneeWorkspaceMemberId) &&
      !isValidUuid(assigneeWorkspaceMemberId)
    ) {
      throw new WorkflowStepExecutorException(
        'Assignee must be a workspace member',
        WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
      );
    }

    if (!isNonEmptyString(text)) {
      throw new WorkflowStepExecutorException(
        'Text is required',
        WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
      );
    }

    const sender =
      await this.workflowRunInboxSenderService.findRunSenderOrThrow(runInfo);
    const executionKey = buildStepExecutionKey({
      stepId: step.id,
      steps,
      context,
    });
    const threadKey = resolveConversationThreadKey({
      conversation,
      defaultScope: 'RUN',
      workflowRunId: runInfo.workflowRunId,
      stepExecutionKey: executionKey,
    });

    const delivery = await this.agentCallerConversationService.sendMessage({
      workspaceId: runInfo.workspaceId,
      sender,
      message: {
        workspaceMemberIds: [workspaceMemberId],
        assigneeWorkspaceMemberId: isNonEmptyString(assigneeWorkspaceMemberId)
          ? assigneeWorkspaceMemberId
          : undefined,
        threadKey,
        // a conversation shared by key holds every run's messages, so each run keys its own
        idempotencyKey:
          conversation?.scope === 'KEY'
            ? `${runInfo.workflowRunId}:${executionKey}`
            : executionKey,
        title: isNonEmptyString(title) ? title : step.name,
        text,
      },
      fallbackThreadKey: `${threadKey}:${runInfo.workflowRunId}:${step.id}`,
      awaitedToolCall: isDefined(toolCall)
        ? {
            ...toolCall,
            permissions:
              await this.workflowExecutionContextService.getExecutionContext(
                runInfo,
              ),
            waitOnAnswer: (postedCall) =>
              this.workflowStepWaitWorkspaceService.arm({
                workspaceId: runInfo.workspaceId,
                workflowRunId: runInfo.workflowRunId,
                stepId: step.id,
                wait: { type: 'ANSWER', ...postedCall },
              }),
          }
        : undefined,
    });

    switch (delivery.status) {
      case 'DELIVERED':
        return { result: { threadId: delivery.threadId } };
      case 'DISMISSED':
        throw new WorkflowStepExecutorException(
          'The recipient deleted this conversation, so the action cannot be approved',
          WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
        );
      // the step waits for the member, and their answer resolves the wait
      case 'AWAITING':
        return {
          wait: {
            type: 'ANSWER',
            threadId: delivery.threadId,
            toolCallId: delivery.toolCallId,
          },
        };
      case 'ANSWERED':
        return { result: { threadId: delivery.threadId, ...delivery.answer } };
    }
  }
}
