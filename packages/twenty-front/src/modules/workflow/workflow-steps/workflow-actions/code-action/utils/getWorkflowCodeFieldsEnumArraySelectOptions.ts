import { getWorkflowCodeFieldsEnumSelectOptions } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/getWorkflowCodeFieldsEnumSelectOptions';
import { isArray, isNonEmptyString } from '@sniptt/guards';
import { type InputSchemaProperty } from 'twenty-shared/workflow';
import { type SelectOption } from 'twenty-ui/primitives/input';

export const getWorkflowCodeFieldsEnumArraySelectOptions = ({
  itemsProperty,
  selectedValues,
  dynamicEnumOptions,
}: {
  itemsProperty: InputSchemaProperty | undefined;
  selectedValues: unknown;
  dynamicEnumOptions?: SelectOption[];
}): SelectOption[] => {
  const enumSelectOptions = [
    ...getWorkflowCodeFieldsEnumSelectOptions(itemsProperty),
    ...(dynamicEnumOptions ?? []),
  ];

  if (!isArray(selectedValues)) {
    return enumSelectOptions;
  }

  const unknownSelectedValues = new Set(
    selectedValues
      .filter(isNonEmptyString)
      .filter(
        (selectedValue) =>
          !enumSelectOptions.some(({ value }) => value === selectedValue),
      ),
  );

  return [
    ...enumSelectOptions,
    ...[...unknownSelectedValues].map((value) => ({ value, label: value })),
  ];
};
