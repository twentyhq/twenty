import { type WorkflowCodeFieldsDynamicEnumOptions } from '@/workflow/workflow-steps/workflow-actions/code-action/types/WorkflowCodeFieldsDynamicEnumOptions';
import { isArray, isString } from '@sniptt/guards';
import { isHttpUrl, isPlainObject } from 'twenty-shared/utils';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { type SelectOption } from 'twenty-ui/primitives/input';

export const parseWorkflowCodeFieldsDynamicEnumOptions = (
  logicFunctionResult: unknown,
): WorkflowCodeFieldsDynamicEnumOptions => {
  const options: SelectOption[] = [];
  let defaultValue: string | null = null;

  if (!isArray(logicFunctionResult)) {
    return { options, defaultValue };
  }

  for (const option of logicFunctionResult) {
    if (isString(option)) {
      options.push({ value: option, label: option });
      continue;
    }

    if (
      !isPlainObject(option) ||
      !isString(option.value) ||
      !isString(option.label)
    ) {
      continue;
    }

    if (option.isDefault === true) {
      defaultValue ??= option.value;
    }

    if (!isString(option.logoUrl) || !isHttpUrl(option.logoUrl)) {
      options.push({ value: option.value, label: option.label });
      continue;
    }

    options.push({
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
    });
  }

  return { options, defaultValue };
};
