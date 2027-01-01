import { Injectable } from '@nestjs/common';

import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/interfaces/workflow-action.interface';

import {
  WorkflowStepExecutorException,
  WorkflowStepExecutorExceptionCode,
} from 'src/modules/workflow/workflow-executor/exceptions/workflow-step-executor.exception';
import { type WorkflowActionInput } from 'src/modules/workflow/workflow-executor/types/workflow-action-input.type';
import { type WorkflowActionOutput } from 'src/modules/workflow/workflow-executor/types/workflow-action-output.type';
import { resolveStepFilters } from 'src/modules/workflow/workflow-executor/utils/resolve-step-filters.util';
import { findMatchingBranch } from 'src/modules/workflow/workflow-executor/workflow-actions/if-else/utils/find-matching-branch.util';
import { type WorkflowIfElseAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

@Injectable()
export class IfElseWorkflowAction implements WorkflowAction<WorkflowIfElseAction> {
  async execute({
    step,
    context,
  }: WorkflowActionInput<WorkflowIfElseAction>): Promise<WorkflowActionOutput> {
    const { stepFilterGroups, stepFilters, branches } = step.settings.input;

    if (!branches || branches.length === 0) {
      throw new WorkflowStepExecutorException(
        'If-else action must have at least one branch',
        WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
      );
    }

    if (!stepFilterGroups || !stepFilters) {
      throw new WorkflowStepExecutorException(
        'If-else action must have stepFilterGroups and stepFilters defined',
        WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
      );
    }

    const resolvedFilters = resolveStepFilters({ stepFilters, context });

    const matchingBranch = findMatchingBranch({
      branches,
      stepFilterGroups,
      resolvedFilters,
    });

    return {
      result: {
        matchingBranchId: matchingBranch.id,
      },
    };
  }
}
