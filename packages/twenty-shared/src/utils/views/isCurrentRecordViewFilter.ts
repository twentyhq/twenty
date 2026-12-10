import { isString } from '@sniptt/guards';

import {
  jsonRelationFilterValueSchema,
  relationFilterValueSchemaObject,
} from '@/utils/filter/utils/validation-schemas/jsonRelationFilterValueSchema';

export const isCurrentRecordViewFilter = ({
  value,
  isExclusiveSelectionRequired = false,
}: {
  value: unknown;
  isExclusiveSelectionRequired?: boolean;
}): boolean => {
  const schema = isString(value)
    ? jsonRelationFilterValueSchema
    : relationFilterValueSchemaObject;
  const selection = schema.safeParse(value).data;

  if (!selection?.isCurrentRecordSelected) {
    return false;
  }
  return (
    !isExclusiveSelectionRequired ||
    (selection.selectedRecordIds.length === 0 &&
      !selection.isCurrentWorkspaceMemberSelected)
  );
};
