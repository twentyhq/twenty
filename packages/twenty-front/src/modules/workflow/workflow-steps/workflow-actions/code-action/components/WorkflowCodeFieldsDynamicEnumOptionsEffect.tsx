import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { EXECUTE_ONE_LOGIC_FUNCTION } from '@/logic-functions/graphql/mutations/executeOneLogicFunction';
import { logicFunctionsSelector } from '@/logic-functions/states/logicFunctionsSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { workflowCodeFieldsDynamicEnumDefaultValueFamilyState } from '@/workflow/workflow-steps/workflow-actions/code-action/states/workflowCodeFieldsDynamicEnumDefaultValueFamilyState';
import { workflowCodeFieldsDynamicEnumOptionsFamilyState } from '@/workflow/workflow-steps/workflow-actions/code-action/states/workflowCodeFieldsDynamicEnumOptionsFamilyState';
import { getWorkflowCodeFieldsDynamicEnumDefaultValue } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/getWorkflowCodeFieldsDynamicEnumDefaultValue';
import { parseWorkflowCodeFieldsDynamicEnumOptions } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/parseWorkflowCodeFieldsDynamicEnumOptions';
import { useMutation } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { useEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { type FunctionInput } from 'twenty-shared/workflow';
import { useToast } from 'twenty-ui/components/feedback';
import { useDebounce } from 'use-debounce';
import {
  type ExecuteOneLogicFunctionMutation,
  type ExecuteOneLogicFunctionMutationVariables,
  LogicFunctionExecutionStatus,
} from '~/generated-metadata/graphql';

type WorkflowCodeFieldsDynamicEnumOptionsEffectProps = {
  instanceId: string;
  optionsLogicFunctionUniversalIdentifier: string;
  stepInput: FunctionInput | undefined;
};

export const WorkflowCodeFieldsDynamicEnumOptionsEffect = ({
  instanceId,
  optionsLogicFunctionUniversalIdentifier,
  stepInput,
}: WorkflowCodeFieldsDynamicEnumOptionsEffectProps) => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const loadErrorMessage = t`The options could not be loaded`;

  const logicFunctions = useAtomStateValue(logicFunctionsSelector);

  const setWorkflowCodeFieldsDynamicEnumOptions = useSetAtomFamilyState(
    workflowCodeFieldsDynamicEnumOptionsFamilyState,
    instanceId,
  );

  const setWorkflowCodeFieldsDynamicEnumDefaultValue = useSetAtomFamilyState(
    workflowCodeFieldsDynamicEnumDefaultValueFamilyState,
    instanceId,
  );

  const [executeOneLogicFunction] = useMutation<
    ExecuteOneLogicFunctionMutation,
    ExecuteOneLogicFunctionMutationVariables
  >(EXECUTE_ONE_LOGIC_FUNCTION);

  const optionsLogicFunctionId = logicFunctions.find(
    (logicFunction) =>
      logicFunction.universalIdentifier ===
      optionsLogicFunctionUniversalIdentifier,
  )?.id;

  // TODO(martmull): any input change re-runs the function, let the schema declare which inputs the options depend on
  const [serializedStepInput] = useDebounce(
    JSON.stringify(stepInput ?? {}),
    500,
  );

  useEffect(() => {
    if (!isDefined(optionsLogicFunctionId)) {
      return;
    }

    let isStale = false;

    executeOneLogicFunction({
      variables: {
        input: {
          id: optionsLogicFunctionId,
          payload: JSON.parse(serializedStepInput),
        },
      },
    })
      .then((result) => {
        if (isStale) {
          return;
        }

        const execution = result.data?.executeOneLogicFunction;

        if (execution?.status === LogicFunctionExecutionStatus.ERROR) {
          enqueueToast({ status: 'error', children: loadErrorMessage });
        }

        setWorkflowCodeFieldsDynamicEnumOptions(
          parseWorkflowCodeFieldsDynamicEnumOptions(execution?.data),
        );
        setWorkflowCodeFieldsDynamicEnumDefaultValue(
          getWorkflowCodeFieldsDynamicEnumDefaultValue(execution?.data),
        );
      })
      .catch((error) => {
        if (isStale) {
          return;
        }

        enqueueToast(getToastOptionsFromError({ error }));
        setWorkflowCodeFieldsDynamicEnumOptions([]);
        setWorkflowCodeFieldsDynamicEnumDefaultValue(null);
      });

    return () => {
      isStale = true;
    };
  }, [
    optionsLogicFunctionId,
    serializedStepInput,
    executeOneLogicFunction,
    setWorkflowCodeFieldsDynamicEnumOptions,
    setWorkflowCodeFieldsDynamicEnumDefaultValue,
    enqueueToast,
    loadErrorMessage,
  ]);

  return null;
};
