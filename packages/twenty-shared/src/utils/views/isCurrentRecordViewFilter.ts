import { isString } from '@sniptt/guards';

import {
  jsonRelationFilterValueSchema,
  relationFilterValueSchemaObject,
} from '@/utils/filter/utils/validation-schemas/jsonRelationFilterValueSchema';

export const isCurrentRecordViewFilter = ({
  value,
  requireExclusiveSelection = false,
}: {
  value: unknown;
  requireExclusiveSelection?: boolean;
}): boolean => {
  const schema = isString(value)
    ? jsonRelationFilterValueSchema
    : relationFilterValueSchemaObject;
  const selection = schema.safeParse(value).data;

  if (!selection?.isCurrentRecordSelected) {
    return false;
  }
  return (
    !requireExclusiveSelection ||
    (selection.selectedRecordIds.length === 0 &&
      !selection.isCurrentWorkspaceMemberSelected)
  );
};
