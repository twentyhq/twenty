import { getRolePermissionFlagUniversalIdentifier } from 'twenty-shared/application';

import {
  APPLICATION,
  buildFlatRoleTarget,
  buildRequestedRoleFixture,
  buildRoleTargetAndAgentMaps,
  WORKSPACE_CUSTOM_APPLICATION,
} from 'src/database/commands/upgrade-version-command/2-66/utils/__tests__/marketplace-application-role.fixtures';
import {
  getHandedOverRoleUniversalIdentifier,
  planStandaloneRoleHandover,
} from 'src/database/commands/upgrade-version-command/2-67/utils/plan-standalone-role-handover.util';
import { getChannelRecordRuleUniversalIdentifier } from 'src/engine/permissions/channel-visibility/utils/get-channel-record-rule-universal-identifier.util';

const ROLE_UNIVERSAL_IDENTIFIER = '0b7f2a35-5c1e-4c6e-9d6f-3a2b1c0d9e8f';
const HANDED_OVER_ROLE_UNIVERSAL_IDENTIFIER =
  getHandedOverRoleUniversalIdentifier({
    originalRoleUniversalIdentifier: ROLE_UNIVERSAL_IDENTIFIER,
    workspaceCustomApplicationUniversalIdentifier: WORKSPACE_CUSTOM_APPLICATION,
  });

const plan = ({
  withChannelRecordGroup = false,
}: { withChannelRecordGroup?: boolean } = {}) => {
  const { requestedFlatRole, flatEntityMaps } = buildRequestedRoleFixture();
  const rule =
    flatEntityMaps.flatRowLevelPermissionRuleMaps.byUniversalIdentifier.rule!;
  const group =
    flatEntityMaps.flatRowLevelPermissionPredicateGroupMaps
      .byUniversalIdentifier.group!;

  flatEntityMaps.flatRowLevelPermissionRuleMaps.byUniversalIdentifier.rule = {
    ...rule,
    applicationUniversalIdentifier: WORKSPACE_CUSTOM_APPLICATION,
  };

  if (withChannelRecordGroup) {
    flatEntityMaps.flatRowLevelPermissionPredicateGroupMaps.byUniversalIdentifier.group =
      {
        ...group,
        universalIdentifier: getChannelRecordRuleUniversalIdentifier({
          ruleUniversalIdentifierSeed: 'attachmentNotOfMessage',
          roleUniversalIdentifier: ROLE_UNIVERSAL_IDENTIFIER,
          kind: 'group',
        }),
      };
  }

  const { flatRoleTargetMaps } = buildRoleTargetAndAgentMaps({
    flatRoleTargets: [
      buildFlatRoleTarget({
        universalIdentifier: 'application-member',
        roleUniversalIdentifier: 'requested-role',
        userWorkspaceId: 'user-workspace-id',
        applicationUniversalIdentifier: APPLICATION,
      }),
      buildFlatRoleTarget({
        universalIdentifier: 'workspace-member',
        roleUniversalIdentifier: 'requested-role',
        userWorkspaceId: 'other-user-workspace-id',
      }),
    ],
    agents: [],
  });

  return planStandaloneRoleHandover({
    flatRole: {
      ...requestedFlatRole,
      universalIdentifier: ROLE_UNIVERSAL_IDENTIFIER,
      roleTargetUniversalIdentifiers: [
        'application-member',
        'workspace-member',
      ],
      rolePermissionFlagUniversalIdentifiers: ['role-permission-flag'],
    },
    label: 'Requested role copy',
    workspaceCustomApplicationUniversalIdentifier: WORKSPACE_CUSTOM_APPLICATION,
    flatEntityMaps: {
      ...flatEntityMaps,
      flatRoleTargetMaps,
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
  }).rows;
};

describe('planStandaloneRoleHandover', () => {
  it('rewrites only the rows the application owns on the role, role targets included', () => {
    expect(plan().map(({ tableName, id }) => [tableName, id])).toEqual([
      ['role', 'requested-role-id'],
      ['fieldPermission', 'rule-field-permission-id'],
      ['rolePermissionFlag', 'role-permission-flag-id'],
      ['rowLevelPermissionPredicateGroup', 'group-id'],
      ['rowLevelPermissionPredicate', 'predicate-id'],
      ['roleTarget', 'application-member-id'],
    ]);
  });

  it('derives a permission flag grant identifier the way the custom app sync does', () => {
    expect(
      plan().find(({ tableName }) => tableName === 'rolePermissionFlag')
        ?.universalIdentifier,
    ).toBe(
      getRolePermissionFlagUniversalIdentifier({
        applicationUniversalIdentifier: WORKSPACE_CUSTOM_APPLICATION,
        roleUniversalIdentifier: HANDED_OVER_ROLE_UNIVERSAL_IDENTIFIER,
        permissionFlagUniversalIdentifier: 'export-csv',
      }),
    );
  });

  it('keeps a channel visibility group recognizable from the new role identifier', () => {
    expect(
      plan({ withChannelRecordGroup: true }).find(
        ({ tableName }) => tableName === 'rowLevelPermissionPredicateGroup',
      )?.universalIdentifier,
    ).toBe(
      getChannelRecordRuleUniversalIdentifier({
        ruleUniversalIdentifierSeed: 'attachmentNotOfMessage',
        roleUniversalIdentifier: HANDED_OVER_ROLE_UNIVERSAL_IDENTIFIER,
        kind: 'group',
      }),
    );
  });
});
