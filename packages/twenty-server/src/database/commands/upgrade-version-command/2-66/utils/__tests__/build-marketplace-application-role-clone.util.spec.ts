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

  it('skips soft-deleted predicates and groups', () => {
    const { requestedFlatRole, flatEntityMaps } = buildRequestedRoleFixture();
    const predicate =
      flatEntityMaps.flatRowLevelPermissionPredicateMaps.byUniversalIdentifier
        .predicate;

    if (predicate === undefined) {
      throw new Error('fixture is missing its predicate');
    }

    flatEntityMaps.flatRowLevelPermissionPredicateMaps.byUniversalIdentifier.predicate =
      { ...predicate, deletedAt: NOW };

    expect(
      buildMarketplaceApplicationRoleClone({
        originalFlatRole: requestedFlatRole,
        cloneRoleId: 'clone-role-id',
        label: 'Requested role copy',
        assignability: ASSIGNABILITY,
        workspaceCustomApplicationUniversalIdentifier:
          WORKSPACE_CUSTOM_APPLICATION,
        flatEntityMaps,
        now: NOW,
      }).rowLevelPermissionPredicates,
    ).toEqual([]);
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
