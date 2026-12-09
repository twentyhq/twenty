import { isArray, isString } from '@sniptt/guards';
import { isPlainObject } from 'twenty-shared/utils';

export const getWorkflowCodeFieldsDynamicEnumDefaultValue = (
  logicFunctionResult: unknown,
): string | null => {
  if (!isArray(logicFunctionResult)) {
    return null;
  }

  for (const option of logicFunctionResult) {
    if (
      isPlainObject(option) &&
      isString(option.value) &&
      isString(option.label) &&
      option.isDefault === true
    ) {
      return option.value;
    }
  }

  return null;
};
