import { isString } from '@sniptt/guards';
import { getConnectionInputProperties } from 'twenty-shared/logic-function';
import { type InputSchema } from 'twenty-shared/workflow';

import { type WorkflowLogicFunctionActionSettings } from 'src/modules/workflow/workflow-executor/workflow-actions/logic-function/types/workflow-logic-function-action-settings.type';

// Only ids the save approved, and only for the function the step names literally
export const getStepConnectionInputIds = ({
  logicFunctionId,
  inputSchema,
  savedSettings,
}: {
  logicFunctionId: string;
  inputSchema: InputSchema | undefined;
  savedSettings: Pick<
    WorkflowLogicFunctionActionSettings,
    'input' | 'approvedConnectionIds'
  >;
}): string[] => {
  if (savedSettings.input.logicFunctionId !== logicFunctionId) {
    return [];
  }

  const approvedConnectionIds = new Set(
    savedSettings.approvedConnectionIds ?? [],
  );

  return getConnectionInputProperties({
    inputSchema,
    input: savedSettings.input.logicFunctionInput,
  })
    .map(({ value }) => value)
    .filter(
      (connectionId): connectionId is string =>
        isString(connectionId) && approvedConnectionIds.has(connectionId),
    );
};
