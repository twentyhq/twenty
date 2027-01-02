import { Injectable } from '@nestjs/common';

import { resolveInput } from 'twenty-shared/utils';

import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/interfaces/workflow-action.interface';

import {
  WorkflowStepExecutorException,
  WorkflowStepExecutorExceptionCode,
} from 'src/modules/workflow/workflow-executor/exceptions/workflow-step-executor.exception';
import { type WorkflowActionInput } from 'src/modules/workflow/workflow-executor/types/workflow-action-input.type';
import { type WorkflowDelayAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import { type WorkflowActionOutput } from 'src/modules/workflow/workflow-executor/types/workflow-action-output.type';
import { computeWorkflowDurationInMs } from 'src/modules/workflow/workflow-executor/utils/compute-workflow-duration-in-ms.util';

@Injectable()
export class DelayWorkflowAction implements WorkflowAction<WorkflowDelayAction> {
  async execute({
    step,
    context,
  }: WorkflowActionInput<WorkflowDelayAction>): Promise<WorkflowActionOutput> {
    const workflowActionInput = resolveInput(
      step.settings.input,
      context,
    ) as WorkflowDelayAction['settings']['input'];

    let delayInMs: number;

    if (workflowActionInput.delayType === 'SCHEDULED_DATE') {
      if (!workflowActionInput.scheduledDateTime) {
        throw new WorkflowStepExecutorException(
          'Scheduled date time is required for scheduled date delay',
          WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
        );
      }

      const scheduledDate = new Date(workflowActionInput.scheduledDateTime);
      const now = new Date();

      delayInMs = scheduledDate.getTime() - now.getTime();

      if (delayInMs < 0) {
        throw new WorkflowStepExecutorException(
          'Scheduled date cannot be in the past',
          WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
        );
      }
    } else if (workflowActionInput.delayType === 'DURATION') {
      if (!workflowActionInput.duration) {
        throw new WorkflowStepExecutorException(
          'Duration is required for duration delay',
          WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
        );
      }

      delayInMs = computeWorkflowDurationInMs(workflowActionInput.duration);
    } else {
      throw new WorkflowStepExecutorException(
        'Invalid delay type',
        WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
      );
    }

    return {
      wait: {
        type: 'TIME',
        resumeAt: new Date(Date.now() + delayInMs).toISOString(),
      },
    };
  }
}
