import { isString } from '@sniptt/guards';
import { getConnectionInputProperties } from 'twenty-shared/logic-function';
import { isValidUuid } from 'twenty-shared/utils';
import { type InputSchema } from 'twenty-shared/workflow';

// Read from the saved step, not the resolved input: saving checked these ids against their editor
export const getStepConnectionInputIds = ({
  inputSchema,
  logicFunctionInput,
}: {
  inputSchema: InputSchema | undefined;
  logicFunctionInput: Record<string, unknown> | undefined;
}): string[] =>
  getConnectionInputProperties(inputSchema)
    .map(({ propertyName }) => logicFunctionInput?.[propertyName])
    .filter(
      (connectionId): connectionId is string =>
        isString(connectionId) && isValidUuid(connectionId),
    );
