import { isNonEmptyString } from '@sniptt/guards';
import {
  arrayOfUuidOrVariableSchema,
  jsonRelationFilterValueSchema,
} from 'twenty-shared/utils';

export type RelationFilterRecordSelection = {
  isCurrentWorkspaceMemberSelected: boolean;
  selectedRecordIds: string[];
};

export type ParsedRelationFilterValue = RelationFilterRecordSelection & {
  isCurrentRecordSelected: boolean;
};

export const parseRelationFilterValue = (
  rawValue: string | null | undefined,
): ParsedRelationFilterValue => {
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

export const buildRelationFilterJsonValue = ({
  isCurrentWorkspaceMemberSelected,
  selectedRecordIds,
}: RelationFilterRecordSelection): string => {
  if (!isCurrentWorkspaceMemberSelected && selectedRecordIds.length === 0) {
    return '';
  }

  return JSON.stringify({
    isCurrentWorkspaceMemberSelected,
    selectedRecordIds,
  });
};
