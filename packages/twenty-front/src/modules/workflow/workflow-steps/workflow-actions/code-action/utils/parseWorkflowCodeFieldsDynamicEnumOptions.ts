import { isArray, isString } from '@sniptt/guards';
import { isPlainObject } from 'twenty-shared/utils';
import { type SelectOption } from 'twenty-ui/primitives/input';

export const parseWorkflowCodeFieldsDynamicEnumOptions = (
  logicFunctionResult: unknown,
): SelectOption[] => {
  if (!isArray(logicFunctionResult)) {
    return [];
  }

  return logicFunctionResult.flatMap((option): SelectOption[] => {
    if (isString(option)) {
      return [{ value: option, label: option }];
    }

    if (
      isPlainObject(option) &&
      isString(option.value) &&
      isString(option.label)
    ) {
      return [{ value: option.value, label: option.label }];
    }

    return [];
  });
};
