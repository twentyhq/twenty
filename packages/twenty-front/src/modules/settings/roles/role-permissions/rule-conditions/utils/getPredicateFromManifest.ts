/* @license Enterprise */

import { type FlattenedRowLevelPermissionPredicateManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type RulePredicate } from '@/settings/roles/role-permissions/rule-conditions/types/RulePredicate';

// Record filters and rule labels address fields by their metadata id
export const getPredicateFromManifest = ({
  predicateManifest,
  fieldMetadataIdByUniversalIdentifier,
}: {
  predicateManifest: Omit<
    FlattenedRowLevelPermissionPredicateManifest,
    'objectUniversalIdentifier' | 'rowLevelPermissionRuleUniversalIdentifier'
  >;
  fieldMetadataIdByUniversalIdentifier: Map<string, string>;
}): RulePredicate => {
  const toFieldMetadataId = (universalIdentifier: string | null | undefined) =>
    isDefined(universalIdentifier)
      ? (fieldMetadataIdByUniversalIdentifier.get(universalIdentifier) ??
        universalIdentifier)
      : null;

  return {
    id: predicateManifest.universalIdentifier,
    rowLevelPermissionPredicateGroupId:
      predicateManifest.predicateGroupUniversalIdentifier,
    positionInRowLevelPermissionPredicateGroup: predicateManifest.position,
    fieldMetadataId:
      fieldMetadataIdByUniversalIdentifier.get(
        predicateManifest.fieldUniversalIdentifier,
      ) ?? predicateManifest.fieldUniversalIdentifier,
    operand: predicateManifest.operand,
    value: predicateManifest.value,
    subFieldName: predicateManifest.subFieldName,
    workspaceMemberFieldMetadataId: toFieldMetadataId(
      predicateManifest.workspaceMemberFieldUniversalIdentifier,
    ),
    workspaceMemberSubFieldName: predicateManifest.workspaceMemberSubFieldName,
    workspaceMemberRelationFieldMetadataId: toFieldMetadataId(
      predicateManifest.workspaceMemberRelationFieldUniversalIdentifier,
    ),
    workspaceMemberRelationFilterFieldMetadataId: toFieldMetadataId(
      predicateManifest.workspaceMemberRelationFilterFieldUniversalIdentifier,
    ),
    workspaceMemberRelationFilterValues:
      predicateManifest.workspaceMemberRelationFilterValues,
  };
};
