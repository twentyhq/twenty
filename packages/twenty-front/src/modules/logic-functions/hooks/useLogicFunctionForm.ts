import {
  type LogicFunctionFormValues,
  useLogicFunctionUpdateFormState,
} from '@/logic-functions/hooks/useLogicFunctionUpdateFormState';
import { usePersistLogicFunction } from '@/logic-functions/hooks/usePersistLogicFunction';
import { buildTriggerSettingsWithInputSchema } from '@/logic-functions/utils/buildTriggerSettingsWithInputSchema';
import { getInputSchemaFromSourceCode } from 'twenty-shared/logic-function';
import { isString } from '@sniptt/guards';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { useDebouncedCallback } from 'use-debounce';

type UnsavedSourceHandlerCode = {
  sourceHandlerCode: string;
  logicFunctionId: string;
};

export const useLogicFunctionForm = ({
  logicFunctionId,
}: {
  logicFunctionId: string;
}) => {
  const { updateLogicFunction } = usePersistLogicFunction();

  const [unsavedSourceHandlerCode, setUnsavedSourceHandlerCode] =
    useState<UnsavedSourceHandlerCode>();

  const { formValues, setFormValues, logicFunction, loading } =
    useLogicFunctionUpdateFormState({
      logicFunctionId,
      shouldKeepSourceHandlerCode:
        isDefined(unsavedSourceHandlerCode) &&
        unsavedSourceHandlerCode.logicFunctionId === logicFunctionId,
    });

  const handleSave = useDebouncedCallback(
    async ({
      targetLogicFunctionId,
      update,
      isSourceHandlerCodeChange = false,
    }: {
      targetLogicFunctionId: string;
      update: LogicFunctionFormValues;
      isSourceHandlerCodeChange?: boolean;
    }) => {
      if (!isSourceHandlerCodeChange) {
        await updateLogicFunction({
          input: { id: targetLogicFunctionId, update },
        });

        return;
      }

      // Not per keystroke: concurrent dynamic imports resolve out of order
      const inferredJsonSchema = await getInputSchemaFromSourceCode(
        update.sourceHandlerCode,
      );

      const triggerSettings = buildTriggerSettingsWithInputSchema({
        formValues: update,
        inferredJsonSchema,
      });

      setFormValues((prevState: LogicFunctionFormValues) => ({
        ...prevState,
        ...triggerSettings,
      }));

      const result = await updateLogicFunction({
        input: {
          id: targetLogicFunctionId,
          update: { ...update, ...triggerSettings },
        },
      });

      if (result.status !== 'successful') {
        return;
      }

      setUnsavedSourceHandlerCode((currentUnsavedSourceHandlerCode) =>
        currentUnsavedSourceHandlerCode?.sourceHandlerCode ===
        update.sourceHandlerCode
          ? undefined
          : currentUnsavedSourceHandlerCode,
      );
    },
    500,
  );

  const onChange = <TKey extends keyof LogicFunctionFormValues>(key: TKey) => {
    return async (value: LogicFunctionFormValues[TKey]) => {
      setFormValues((prevState: LogicFunctionFormValues) => ({
        ...prevState,
        [key]: value,
      }));

      const isSourceHandlerCodeChange =
        key === 'sourceHandlerCode' && isString(value);

      if (isSourceHandlerCodeChange) {
        setUnsavedSourceHandlerCode({
          sourceHandlerCode: value,
          logicFunctionId,
        });
      }

      await handleSave({
        targetLogicFunctionId: logicFunctionId,
        update: { ...formValues, [key]: value },
        isSourceHandlerCodeChange,
      });
    };
  };

  return {
    formValues,
    setFormValues,
    logicFunction,
    loading,
    onChange,
  };
};
