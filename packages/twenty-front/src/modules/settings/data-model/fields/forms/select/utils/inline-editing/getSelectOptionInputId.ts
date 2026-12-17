import { type SelectOptionInputColumn } from '@/settings/data-model/fields/forms/select/types/SelectOptionInputColumn';

export const getSelectOptionInputId = ({
  optionId,
  column,
}: {
  optionId: string;
  column: SelectOptionInputColumn;
}) => `select-option-${column}-${optionId}`;
