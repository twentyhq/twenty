import { EXECUTE_ONE_LOGIC_FUNCTION } from '@/logic-functions/graphql/mutations/executeOneLogicFunction';
import { logicFunctionsSelector } from '@/logic-functions/states/logicFunctionsSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { parseWorkflowCodeFieldsDynamicEnumOptions } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/parseWorkflowCodeFieldsDynamicEnumOptions';
import { useMutation } from '@apollo/client/react';
import { useEffect, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { type SelectOption } from 'twenty-ui/primitives/input';
import {
  type ExecuteOneLogicFunctionMutation,
  type ExecuteOneLogicFunctionMutationVariables,
} from '~/generated-metadata/graphql';

export const useWorkflowCodeFieldsDynamicEnumOptions = (
  optionsLogicFunctionUniversalIdentifier: string | undefined,
): SelectOption[] => {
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

  useEffect(() => {
    if (!isDefined(optionsLogicFunctionId)) {
      return;
    }

    executeOneLogicFunction({
      variables: { input: { id: optionsLogicFunctionId, payload: {} } },
    })
      .then((result) =>
        setDynamicEnumOptions(
          parseWorkflowCodeFieldsDynamicEnumOptions(
            result.data?.executeOneLogicFunction.data,
          ),
        ),
      )
      // A failing options function leaves the select empty instead of breaking the step editor
      .catch(() => setDynamicEnumOptions([]));
  }, [optionsLogicFunctionId, executeOneLogicFunction]);

  return dynamicEnumOptions;
};
