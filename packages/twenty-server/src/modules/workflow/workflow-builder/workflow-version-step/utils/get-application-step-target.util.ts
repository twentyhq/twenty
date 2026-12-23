import { WorkflowActionType } from 'twenty-shared/workflow';

import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

export type ApplicationStepTarget = {
  type: 'logicFunction' | 'mcpServer';
  id: string;
};

export const getApplicationStepTarget = (
  step: WorkflowAction,
): ApplicationStepTarget | undefined => {
  switch (step.type) {
    case WorkflowActionType.LOGIC_FUNCTION:
      return { type: 'logicFunction', id: step.settings.input.logicFunctionId };
    case WorkflowActionType.MCP_TOOL:
      return { type: 'mcpServer', id: step.settings.input.mcpServerId };
    default:
      return undefined;
  }
};
