import {
  convertViewFilterValueToString,
  isDefined,
  jsonRelationFilterValueSchema,
} from 'twenty-shared/utils';

// Relation and actor workspaceMemberId values share this shape
export const isCurrentWorkspaceMemberPredicateValue = (
  value: unknown,
): boolean =>
  isDefined(value) &&
  (jsonRelationFilterValueSchema.safeParse(
    convertViewFilterValueToString(value),
  ).data?.isCurrentWorkspaceMemberSelected ??
    false);
