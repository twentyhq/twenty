import { Injectable } from '@nestjs/common';

import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/interfaces/workflow-action.interface';

import { type WorkflowActionOutput } from 'src/modules/workflow/workflow-executor/types/workflow-action-output.type';
import { type WorkflowEmptyAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

@Injectable()
export class EmptyWorkflowAction implements WorkflowAction<WorkflowEmptyAction> {
  async execute(): Promise<WorkflowActionOutput> {
    return { result: {} };
  }
}
