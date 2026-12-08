import { isArray, isString } from '@sniptt/guards';
import { isHttpUrl, isPlainObject } from 'twenty-shared/utils';
import { Avatar } from 'twenty-ui/primitives/data-display';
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
      if (!isString(option.logoUrl) || !isHttpUrl(option.logoUrl)) {
        return [{ value: option.value, label: option.label }];
      }

      return [
        {
          value: option.value,
          label: option.label,
          LeftComponent: (
            <Avatar
              shape="square"
              size="md"
              name={option.label}
              src={option.logoUrl}
            />
          ),
        },
      ];
    }

    return [];
  });
};
