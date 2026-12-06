import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';

export const getPredicateSignature = (
  predicate: NonNullable<
    RoleWithPartialMembers['rowLevelPermissionPredicates']
  >[number],
) =>
  JSON.stringify([
    predicate.fieldMetadataId,
    predicate.relationFieldMetadataId ?? null,
    predicate.operand,
    predicate.value ?? null,
    predicate.subFieldName ?? null,
    predicate.workspaceMemberFieldMetadataId ?? null,
    predicate.workspaceMemberSubFieldName ?? null,
  ]);
