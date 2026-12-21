import { type RelationFilterValue } from '@/object-record/record-filter/types/RelationFilterValue';
import { isNonEmptyString } from '@sniptt/guards';
import {
  arrayOfUuidOrVariableSchema,
  jsonRelationFilterValueSchema,
} from 'twenty-shared/utils';

export const parseRelationFilterValue = (
  rawValue: string | null | undefined,
): RelationFilterValue => {
  if (!isNonEmptyString(rawValue)) {
    return {
      isCurrentWorkspaceMemberSelected: false,
      isCurrentRecordSelected: false,
      selectedRecordIds: [],
    };
  }

  const parsed = jsonRelationFilterValueSchema
    .catch({
      isCurrentWorkspaceMemberSelected: false,
      selectedRecordIds: arrayOfUuidOrVariableSchema.parse(rawValue),
    })
    .parse(rawValue);

  return {
    isCurrentWorkspaceMemberSelected:
      parsed.isCurrentWorkspaceMemberSelected ?? false,
    isCurrentRecordSelected: parsed.isCurrentRecordSelected ?? false,
    selectedRecordIds: parsed.selectedRecordIds,
  };
};
