import { isString } from '@sniptt/guards';
import { getConnectionInputProperties } from 'twenty-shared/logic-function';
import { isValidUuid } from 'twenty-shared/utils';
import { type InputSchema } from 'twenty-shared/workflow';

import { type WorkflowLogicFunctionActionInput } from 'src/modules/workflow/workflow-executor/workflow-actions/logic-function/types/workflow-logic-function-action-input.type';

// Read from the saved step, not the resolved input: saving checked these ids against their editor,
// and only for the function the step names literally
export const getStepConnectionInputIds = ({
  logicFunctionId,
  inputSchema,
  savedInput,
}: {
  logicFunctionId: string;
  inputSchema: InputSchema | undefined;
  savedInput: WorkflowLogicFunctionActionInput;
}): string[] =>
  savedInput.logicFunctionId !== logicFunctionId
    ? []
    : getConnectionInputProperties({
        inputSchema,
        input: savedInput.logicFunctionInput,
      })
        .map(({ value }) => value)
        .filter(
          (connectionId): connectionId is string =>
            isString(connectionId) && isValidUuid(connectionId),
        );
