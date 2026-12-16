import { mergeDefaultFunctionInputAndFunctionInput } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/mergeDefaultFunctionInputAndFunctionInput';
import { isObject } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import {
  type FunctionInput,
  getFunctionInputFromInputSchema,
  type InputSchema,
} from 'twenty-shared/workflow';

export const getLogicFunctionActionInput = ({
  inputSchema,
  logicFunctionInput,
}: {
  inputSchema: InputSchema | null | undefined;
  logicFunctionInput: FunctionInput | null | undefined;
}): FunctionInput => {
  const storedInput = logicFunctionInput ?? {};

  if (!isDefined(inputSchema)) {
    return storedInput;
  }

  const defaultInput = getFunctionInputFromInputSchema(inputSchema)[0];

  if (!isObject(defaultInput)) {
    return storedInput;
  }

  return mergeDefaultFunctionInputAndFunctionInput({
    newInput: defaultInput,
    oldInput: storedInput,
  });
};
