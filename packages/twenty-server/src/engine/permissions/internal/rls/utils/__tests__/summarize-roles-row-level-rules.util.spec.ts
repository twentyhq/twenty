import {
  type ObjectRecordsPermissions,
  type RowLevelPermissionPredicate,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { summarizeRolesRowLevelRules } from 'src/engine/permissions/internal/rls/utils/summarize-roles-row-level-rules.util';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

const buildPredicate = (
  predicate: Partial<RowLevelPermissionPredicate> &
    Pick<RowLevelPermissionPredicate, 'id'>,
): RowLevelPermissionPredicate => ({
  fieldMetadataId: 'ownerField',
  objectMetadataId: 'opportunity',
  operand: RowLevelPermissionPredicateOperand.IS,
  value: null,
  subFieldName: null,
  rowLevelPermissionPredicateGroupId: null,
  workspaceMemberFieldMetadataId: null,
  workspaceMemberSubFieldName: null,
  roleId: 'sales',
  ...predicate,
});

const buildObjectPermissions = (
  predicates: RowLevelPermissionPredicate[] | undefined,
): ObjectRecordsPermissions => ({
  canCreateAllRecords: true,
  canReadAllRecords: false,
  canUpdateAllRecords: false,
  canSoftDeleteAllRecords: false,
  canDestroyAllRecords: false,
  unreadableFields: [],
  uneditableFields: [],
  rowLevelRecordsPermissions: isDefined(predicates)
    ? [
        {
          ruleId: 'rule',
          canCreateRecords: false,
          canReadRecords: true,
          canUpdateRecords: false,
          canSoftDeleteRecords: false,
          canDestroyRecords: false,
          predicates,
          predicateGroups: [],
          unreadableFields: [],
          uneditableFields: [],
        },
      ]
    : undefined,
});

const buildRole = (
  objects: RoleRecordsPermissions['objects'],
): RoleRecordsPermissions => ({
  canReadAllRecords: false,
  canUpdateAllRecords: false,
  canSoftDeleteAllRecords: false,
  canDestroyAllRecords: false,
  objects,
});

const ownedByMember = buildPredicate({
  id: 'ownedByMember',
  workspaceMemberFieldMetadataId: 'workspaceMemberId',
});
const sameTeamForSales = buildPredicate({
  id: 'sameTeamForSales',
  workspaceMemberFieldMetadataId: 'teamId',
  workspaceMemberRelationFieldMetadataId: 'teamRelation',
});
const sameTeamForSupport = buildPredicate({
  id: 'sameTeamForSupport',
  roleId: 'support',
  workspaceMemberFieldMetadataId: 'teamId',
  workspaceMemberRelationFieldMetadataId: 'teamRelation',
});
const isOpen = buildPredicate({ id: 'isOpen', value: 'OPEN' });

const rolesPermissions: Record<string, RoleRecordsPermissions> = {
  sales: buildRole({
    opportunity: buildObjectPermissions([ownedByMember, sameTeamForSales]),
    company: buildObjectPermissions(undefined),
  }),
  support: buildRole({
    opportunity: buildObjectPermissions([sameTeamForSupport, isOpen]),
    task: buildObjectPermissions([]),
  }),
};

describe('summarizeRolesRowLevelRules', () => {
  it('should list the predicates bound to a workspace member across every role', () => {
    expect(
      summarizeRolesRowLevelRules(rolesPermissions)
        .workspaceMemberBoundPredicates,
    ).toEqual([ownedByMember, sameTeamForSales, sameTeamForSupport]);
  });

  it('should keep one workspace member relation predicate per member field', () => {
    expect(
      summarizeRolesRowLevelRules(rolesPermissions)
        .workspaceMemberRelationPredicates,
    ).toEqual([sameTeamForSupport]);
  });

  it('should mark an object restricted when any role has row level rules on it, even an empty list', () => {
    expect([
      ...summarizeRolesRowLevelRules(rolesPermissions)
        .objectMetadataIdsRestrictedByRlsRule,
    ]).toEqual(['opportunity', 'task']);
  });

  it('should return the same summary for the same roles permissions snapshot', () => {
    expect(summarizeRolesRowLevelRules(rolesPermissions)).toBe(
      summarizeRolesRowLevelRules(rolesPermissions),
    );
  });

  it('should summarize another snapshot on its own', () => {
    expect(
      summarizeRolesRowLevelRules({ sales: rolesPermissions.sales })
        .workspaceMemberRelationPredicates,
    ).toEqual([sameTeamForSales]);
  });
});
