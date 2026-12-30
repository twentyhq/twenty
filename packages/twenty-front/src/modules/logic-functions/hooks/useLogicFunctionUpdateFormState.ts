import { useGetOneLogicFunction } from '@/logic-functions/hooks/useGetOneLogicFunction';
import { type Dispatch, type SetStateAction, useEffect, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import {
  type ToolTriggerSettings,
  type WorkflowActionTriggerSettings,
} from 'twenty-shared/application';
import { type FindOneLogicFunctionQuery } from '~/generated-metadata/graphql';
import { useGetLogicFunctionSourceCode } from '@/logic-functions/hooks/useGetLogicFunctionSourceCode';

export type LogicFunctionFormValues = {
  name: string;
  description: string;
  timeoutSeconds: number;
  sourceHandlerCode: string;
  toolTriggerSettings: ToolTriggerSettings | null;
  workflowActionTriggerSettings: WorkflowActionTriggerSettings | null;
};

type SetLogicFunctionFormValues = Dispatch<
  SetStateAction<LogicFunctionFormValues>
>;

export const useLogicFunctionUpdateFormState = ({
  logicFunctionId,
  shouldKeepSourceHandlerCode = false,
}: {
  logicFunctionId: string;
  shouldKeepSourceHandlerCode?: boolean;
}): {
  formValues: LogicFunctionFormValues;
  logicFunction: FindOneLogicFunctionQuery['findOneLogicFunction'] | null;
  setFormValues: SetLogicFunctionFormValues;
  loading: boolean;
} => {
  const [formValues, setFormValues] = useState<LogicFunctionFormValues>({
    name: '',
    description: '',
    sourceHandlerCode: '',
    timeoutSeconds: 300,
    toolTriggerSettings: null,
    workflowActionTriggerSettings: null,
  });

  const { sourceHandlerCode, loading: logicFunctionSourceCodeLoading } =
    useGetLogicFunctionSourceCode({
      logicFunctionId,
    });

  const { logicFunction, loading: logicFunctionLoading } =
    useGetOneLogicFunction({
      id: logicFunctionId,
    });

  useEffect(() => {
    if (isDefined(logicFunction)) {
      setFormValues((prevState) => ({
        ...prevState,
        name: logicFunction.name || '',
        description: logicFunction.description || '',
        timeoutSeconds: logicFunction.timeoutSeconds ?? 300,
        toolTriggerSettings: logicFunction.toolTriggerSettings ?? null,
        workflowActionTriggerSettings:
          logicFunction.workflowActionTriggerSettings ?? null,
      }));
    }
  }, [logicFunction]);

  const [handledSourceHandlerCode, setHandledSourceHandlerCode] = useState<
    string | undefined
  >(undefined);

  useEffect(() => {
    if (
      !isDefined(sourceHandlerCode) ||
      sourceHandlerCode === handledSourceHandlerCode
    ) {
      return;
    }

    setHandledSourceHandlerCode(sourceHandlerCode);

    if (!shouldKeepSourceHandlerCode) {
      setFormValues((prev) => ({
        ...prev,
        sourceHandlerCode,
      }));
    }
  }, [
    sourceHandlerCode,
    handledSourceHandlerCode,
    shouldKeepSourceHandlerCode,
  ]);

  return {
    formValues,
    setFormValues,
    logicFunction,
    loading: logicFunctionLoading || logicFunctionSourceCodeLoading,
  };
};
