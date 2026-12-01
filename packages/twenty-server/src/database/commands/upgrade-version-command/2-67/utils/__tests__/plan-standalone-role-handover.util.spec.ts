import {
  APPLICATION,
  buildFlatRoleTarget,
  buildRequestedRoleFixture,
  buildRoleTargetAndAgentMaps,
  WORKSPACE_CUSTOM_APPLICATION,
} from 'src/database/commands/upgrade-version-command/2-66/utils/__tests__/marketplace-application-role.fixtures';
import { planStandaloneRoleHandover } from 'src/database/commands/upgrade-version-command/2-67/utils/plan-standalone-role-handover.util';

describe('planStandaloneRoleHandover', () => {
  it('rewrites only the rows the application owns on the role, role targets included', () => {
    const { requestedFlatRole, flatEntityMaps } = buildRequestedRoleFixture();
    const rule =
      flatEntityMaps.flatRowLevelPermissionRuleMaps.byUniversalIdentifier.rule!;

    flatEntityMaps.flatRowLevelPermissionRuleMaps.byUniversalIdentifier.rule = {
      ...rule,
      applicationUniversalIdentifier: WORKSPACE_CUSTOM_APPLICATION,
    };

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

    expect(
      planStandaloneRoleHandover({
        flatRole: {
          ...requestedFlatRole,
          roleTargetUniversalIdentifiers: [
            'application-member',
            'workspace-member',
          ],
        },
        label: 'Requested role copy',
        assignability: {
          canBeAssignedToUsers: true,
          canBeAssignedToApiKeys: false,
          canBeAssignedToAgents: true,
        },
        workspaceCustomApplicationUniversalIdentifier:
          WORKSPACE_CUSTOM_APPLICATION,
        flatEntityMaps: { ...flatEntityMaps, flatRoleTargetMaps },
      }).rows.map(({ tableName, id }) => [tableName, id]),
    ).toEqual([
      ['role', 'requested-role-id'],
      ['fieldPermission', 'rule-field-permission-id'],
      ['rowLevelPermissionPredicateGroup', 'group-id'],
      ['rowLevelPermissionPredicate', 'predicate-id'],
      ['roleTarget', 'application-member-id'],
    ]);
  });
});
