import {
  buildRequestedRoleFixture,
  NOW,
  WORKSPACE_CUSTOM_APPLICATION,
} from 'src/database/commands/upgrade-version-command/2-66/utils/__tests__/marketplace-application-role.fixtures';
import {
  buildMarketplaceApplicationRoleClone,
  computeMarketplaceApplicationRoleCloneLabel,
} from 'src/database/commands/upgrade-version-command/2-66/utils/build-marketplace-application-role-clone.util';

const ASSIGNABILITY = {
  canBeAssignedToUsers: true,
  canBeAssignedToApiKeys: true,
  canBeAssignedToAgents: true,
};

const buildClone = () => {
  const { requestedFlatRole, flatEntityMaps } = buildRequestedRoleFixture();

  return buildMarketplaceApplicationRoleClone({
    originalFlatRole: requestedFlatRole,
    cloneRoleId: 'clone-role-id',
    label: 'Requested role copy',
    assignability: ASSIGNABILITY,
    workspaceCustomApplicationUniversalIdentifier: WORKSPACE_CUSTOM_APPLICATION,
    flatEntityMaps,
    now: NOW,
  });
};

const buildCloneWithSoftDeleted = (
  flatEntityMapsKey:
    | 'flatRowLevelPermissionPredicateMaps'
    | 'flatRowLevelPermissionPredicateGroupMaps',
  universalIdentifier: string,
) => {
  const { requestedFlatRole, flatEntityMaps } = buildRequestedRoleFixture();
  const byUniversalIdentifier =
    flatEntityMaps[flatEntityMapsKey].byUniversalIdentifier;

  byUniversalIdentifier[universalIdentifier] = {
    ...byUniversalIdentifier[universalIdentifier]!,
    deletedAt: NOW,
  };

  return buildMarketplaceApplicationRoleClone({
    originalFlatRole: requestedFlatRole,
    cloneRoleId: 'clone-role-id',
    label: 'Requested role copy',
    assignability: ASSIGNABILITY,
    workspaceCustomApplicationUniversalIdentifier: WORKSPACE_CUSTOM_APPLICATION,
    flatEntityMaps,
    now: NOW,
  });
};

describe('buildMarketplaceApplicationRoleClone', () => {
  it('keeps the grants and predicates, and points the copies at each other', () => {
    const clone = buildClone();
    const [rule] = clone.rowLevelPermissionRules;
    const [group] = clone.rowLevelPermissionPredicateGroups;
    const [predicate] = clone.rowLevelPermissionPredicates;
    const [ruleFieldPermission] = clone.fieldPermissions;

    expect(rule).toMatchObject({
      objectMetadataUniversalIdentifier: 'company',
      canReadRecords: true,
      canUpdateRecords: true,
    });
    expect(group).toMatchObject({
      logicalOperator: 'AND',
      rowLevelPermissionRuleUniversalIdentifier: rule.universalIdentifier,
      parentRowLevelPermissionPredicateGroupUniversalIdentifier: null,
    });
    expect(predicate).toMatchObject({
      operand: 'IS',
      value: 'Acme',
      fieldMetadataUniversalIdentifier: 'company-name',
      rowLevelPermissionPredicateGroupUniversalIdentifier:
        group.universalIdentifier,
      rowLevelPermissionRuleUniversalIdentifier: rule.universalIdentifier,
    });
    expect(ruleFieldPermission).toMatchObject({
      rowLevelPermissionPredicateGroupUniversalIdentifier:
        group.universalIdentifier,
      rowLevelPermissionRuleUniversalIdentifier: rule.universalIdentifier,
    });
  });

  it('skips a soft-deleted predicate', () => {
    const clone = buildCloneWithSoftDeleted(
      'flatRowLevelPermissionPredicateMaps',
      'predicate',
    );

    expect(clone.rowLevelPermissionPredicates).toEqual([]);
    expect(clone.rowLevelPermissionPredicateGroups).toHaveLength(1);
  });

  it('skips a soft-deleted group with the predicates and field permissions in it', () => {
    const clone = buildCloneWithSoftDeleted(
      'flatRowLevelPermissionPredicateGroupMaps',
      'group',
    );

    expect(clone.rowLevelPermissionPredicateGroups).toEqual([]);
    expect(clone.rowLevelPermissionPredicates).toEqual([]);
    expect(clone.fieldPermissions).toEqual([]);
    expect(clone.rowLevelPermissionRules).toHaveLength(1);
  });
});

describe('computeMarketplaceApplicationRoleCloneLabel', () => {
  it('suffixes the label until it is free', () => {
    expect(
      computeMarketplaceApplicationRoleCloneLabel({
        originalLabel: 'Partner',
        takenLabels: new Set(['Partner', 'Partner copy', 'Partner copy 2']),
      }),
    ).toBe('Partner copy 3');
  });
});
