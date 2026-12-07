import { type InputSchemaProperty } from 'twenty-shared/workflow';
import { type SelectOption } from 'twenty-ui/primitives/input';

export const getWorkflowCodeFieldsEnumSelectOptions = (
  property: InputSchemaProperty | undefined,
  dynamicEnumOptions: SelectOption[] = [],
): SelectOption[] => [
  ...(property?.enum ?? []).map((value) => ({ value, label: value })),
  ...dynamicEnumOptions,
];
