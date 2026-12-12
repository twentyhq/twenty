import { getRolePermissionFlagUniversalIdentifier } from 'twenty-shared/application';

import {
  APPLICATION,
  buildRequestedRoleFixture,
  NOW,
  WORKSPACE_CUSTOM_APPLICATION,
} from 'src/database/commands/upgrade-version-command/2-66/utils/__tests__/marketplace-application-role.fixtures';
import {
  buildMarketplaceApplicationRoleClone,
  computeMarketplaceApplicationRoleCloneLabel,
  getMarketplaceApplicationRoleCloneUniversalIdentifier,
} from 'src/database/commands/upgrade-version-command/2-66/utils/build-marketplace-application-role-clone.util';
import { getChannelRecordRuleUniversalIdentifier } from 'src/engine/permissions/channel-visibility/utils/get-channel-record-rule-universal-identifier.util';

const ROLE_UNIVERSAL_IDENTIFIER = '0b7f2a35-5c1e-4c6e-9d6f-3a2b1c0d9e8f';
const CLONE_ROLE_UNIVERSAL_IDENTIFIER =
  getMarketplaceApplicationRoleCloneUniversalIdentifier({
    originalRoleUniversalIdentifier: ROLE_UNIVERSAL_IDENTIFIER,
    workspaceCustomApplicationUniversalIdentifier: WORKSPACE_CUSTOM_APPLICATION,
  });

const ASSIGNABILITY = {
  canBeAssignedToUsers: true,
  canBeAssignedToApiKeys: true,
  canBeAssignedToAgents: true,
};

const buildClone = () => {
  const { requestedFlatRole, flatEntityMaps } = buildRequestedRoleFixture();

  return buildMarketplaceApplicationRoleClone({
    originalFlatRole: {
      ...requestedFlatRole,
      universalIdentifier: ROLE_UNIVERSAL_IDENTIFIER,
    },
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
    originalFlatRole: {
      ...requestedFlatRole,
      universalIdentifier: ROLE_UNIVERSAL_IDENTIFIER,
    },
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

  it('derives the permission flag grants and the 2.64 channel visibility rows from the clone role', () => {
    const { requestedFlatRole, flatEntityMaps } = buildRequestedRoleFixture();
    const channelGroupUniversalIdentifier = (roleUniversalIdentifier: string) =>
      getChannelRecordRuleUniversalIdentifier({
        ruleUniversalIdentifierSeed: 'attachmentNotOfMessage',
        roleUniversalIdentifier,
        kind: 'group',
      });
    const group =
      flatEntityMaps.flatRowLevelPermissionPredicateGroupMaps
        .byUniversalIdentifier.group!;

    flatEntityMaps.flatRowLevelPermissionPredicateGroupMaps.byUniversalIdentifier.group =
      {
        ...group,
        universalIdentifier: channelGroupUniversalIdentifier(
          ROLE_UNIVERSAL_IDENTIFIER,
        ),
      };

    const predicate =
      flatEntityMaps.flatRowLevelPermissionPredicateMaps.byUniversalIdentifier
        .predicate!;

    flatEntityMaps.flatRowLevelPermissionPredicateMaps.byUniversalIdentifier.predicate =
      {
        ...predicate,
        rowLevelPermissionPredicateGroupUniversalIdentifier:
          channelGroupUniversalIdentifier(ROLE_UNIVERSAL_IDENTIFIER),
      };

    const clone = buildMarketplaceApplicationRoleClone({
      originalFlatRole: {
        ...requestedFlatRole,
        universalIdentifier: ROLE_UNIVERSAL_IDENTIFIER,
        rolePermissionFlagUniversalIdentifiers: ['role-permission-flag'],
      },
      cloneRoleId: 'clone-role-id',
      label: 'Requested role copy',
      assignability: ASSIGNABILITY,
      workspaceCustomApplicationUniversalIdentifier:
        WORKSPACE_CUSTOM_APPLICATION,
      flatEntityMaps: {
        ...flatEntityMaps,
        flatRolePermissionFlagMaps: {
          byUniversalIdentifier: {
            'role-permission-flag': {
              id: 'role-permission-flag-id',
              universalIdentifier: 'role-permission-flag',
              applicationUniversalIdentifier: APPLICATION,
              permissionFlagUniversalIdentifier: 'export-csv',
            },
          },
          universalIdentifierById: {},
          universalIdentifiersByApplicationId: {},
        } as unknown as typeof flatEntityMaps.flatRolePermissionFlagMaps,
      },
      now: NOW,
    });

    expect(clone.rolePermissionFlags[0].universalIdentifier).toBe(
      getRolePermissionFlagUniversalIdentifier({
        applicationUniversalIdentifier: WORKSPACE_CUSTOM_APPLICATION,
        roleUniversalIdentifier: CLONE_ROLE_UNIVERSAL_IDENTIFIER,
        permissionFlagUniversalIdentifier: 'export-csv',
      }),
    );
    expect(clone.rowLevelPermissionPredicateGroups[0].universalIdentifier).toBe(
      channelGroupUniversalIdentifier(CLONE_ROLE_UNIVERSAL_IDENTIFIER),
    );
    expect(
      clone.rowLevelPermissionPredicates[0]
        .rowLevelPermissionPredicateGroupUniversalIdentifier,
    ).toBe(channelGroupUniversalIdentifier(CLONE_ROLE_UNIVERSAL_IDENTIFIER));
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
