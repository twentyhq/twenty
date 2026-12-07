import { EXECUTE_ONE_LOGIC_FUNCTION } from '@/logic-functions/graphql/mutations/executeOneLogicFunction';
import { logicFunctionsSelector } from '@/logic-functions/states/logicFunctionsSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { parseWorkflowCodeFieldsDynamicEnumOptions } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/parseWorkflowCodeFieldsDynamicEnumOptions';
import { useMutation } from '@apollo/client/react';
import { useEffect, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { type FunctionInput } from 'twenty-shared/workflow';
import { type SelectOption } from 'twenty-ui/primitives/input';
import { useDebounce } from 'use-debounce';
import {
  type ExecuteOneLogicFunctionMutation,
  type ExecuteOneLogicFunctionMutationVariables,
} from '~/generated-metadata/graphql';

export const useWorkflowCodeFieldsDynamicEnumOptions = ({
  optionsLogicFunctionUniversalIdentifier,
  stepInput,
}: {
  optionsLogicFunctionUniversalIdentifier: string | undefined;
  stepInput: FunctionInput | undefined;
}): SelectOption[] => {
  const logicFunctions = useAtomStateValue(logicFunctionsSelector);
  const [dynamicEnumOptions, setDynamicEnumOptions] = useState<SelectOption[]>(
    [],
  );
  const [executeOneLogicFunction] = useMutation<
    ExecuteOneLogicFunctionMutation,
    ExecuteOneLogicFunctionMutationVariables
  >(EXECUTE_ONE_LOGIC_FUNCTION);

  const optionsLogicFunctionId = isDefined(
    optionsLogicFunctionUniversalIdentifier,
  )
    ? logicFunctions.find(
        (logicFunction) =>
          logicFunction.universalIdentifier ===
          optionsLogicFunctionUniversalIdentifier,
      )?.id
    : undefined;

  // shortcut: any input change re-runs the function, declare dependencies in the schema if runs get costly
  const [serializedStepInput] = useDebounce(
    JSON.stringify(stepInput ?? {}),
    500,
  );

  useEffect(() => {
    if (!isDefined(optionsLogicFunctionId)) {
      return;
    }

    let isOutdated = false;

    executeOneLogicFunction({
      variables: {
        input: {
          id: optionsLogicFunctionId,
          payload: JSON.parse(serializedStepInput),
        },
      },
    })
      .then((result) => {
        if (!isOutdated) {
          setDynamicEnumOptions(
            parseWorkflowCodeFieldsDynamicEnumOptions(
              result.data?.executeOneLogicFunction.data,
            ),
          );
        }
      })
      // A failing options function leaves the select empty instead of breaking the step editor
      .catch(() => {
        if (!isOutdated) {
          setDynamicEnumOptions([]);
        }
      });

    return () => {
      isOutdated = true;
    };
  }, [optionsLogicFunctionId, serializedStepInput, executeOneLogicFunction]);

  return dynamicEnumOptions;
};
