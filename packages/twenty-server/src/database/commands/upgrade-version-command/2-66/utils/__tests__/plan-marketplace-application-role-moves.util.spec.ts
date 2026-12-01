import {
  APPLICATION,
  buildFlatRole,
  buildFlatRoleTarget,
  buildRequestedRoleFixture,
  buildRoleTargetAndAgentMaps,
  NOW,
  withFlatRoles,
  WORKSPACE_CUSTOM_APPLICATION,
} from 'src/database/commands/upgrade-version-command/2-66/utils/__tests__/marketplace-application-role.fixtures';
import { getMarketplaceApplicationRoleCloneUniversalIdentifier } from 'src/database/commands/upgrade-version-command/2-66/utils/build-marketplace-application-role-clone.util';
import {
  buildMarketplaceApplicationRoleMoveOperations,
  planMarketplaceApplicationRoleMoves,
  type PendingInvitation,
} from 'src/database/commands/upgrade-version-command/2-66/utils/plan-marketplace-application-role-moves.util';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';

const CLONE_ROLE_UNIVERSAL_IDENTIFIER =
  getMarketplaceApplicationRoleCloneUniversalIdentifier({
    originalRoleUniversalIdentifier: 'requested-role',
    workspaceCustomApplicationUniversalIdentifier: WORKSPACE_CUSTOM_APPLICATION,
  });

const OUTSIDE_HOLDERS = [
  buildFlatRoleTarget({
    universalIdentifier: 'member',
    roleUniversalIdentifier: 'requested-role',
    userWorkspaceId: 'user-workspace-id',
  }),
  buildFlatRoleTarget({
    universalIdentifier: 'api-key',
    roleUniversalIdentifier: 'requested-role',
    apiKeyId: 'api-key-id',
  }),
  buildFlatRoleTarget({
    universalIdentifier: 'webhook',
    roleUniversalIdentifier: 'requested-role',
    webhookUniversalIdentifier: 'webhook',
  }),
  buildFlatRoleTarget({
    universalIdentifier: 'custom-agent',
    roleUniversalIdentifier: 'requested-role',
    agentUniversalIdentifier: 'custom-agent',
  }),
];

const OWN_AGENT_TARGET = buildFlatRoleTarget({
  universalIdentifier: 'own-agent',
  roleUniversalIdentifier: 'requested-role',
  agentUniversalIdentifier: 'own-agent',
  applicationUniversalIdentifier: APPLICATION,
});

const plan = ({
  flatRoleTargets = [...OUTSIDE_HOLDERS, OWN_AGENT_TARGET],
  workspaceDefaultRoleId = null,
  pendingInvitations = [],
  extraFlatRoles = [],
  requestedRoleOverrides = {},
}: {
  flatRoleTargets?: ReturnType<typeof buildFlatRoleTarget>[];
  workspaceDefaultRoleId?: string | null;
  pendingInvitations?: PendingInvitation[];
  extraFlatRoles?: FlatRole[];
  requestedRoleOverrides?: Partial<FlatRole>;
} = {}) => {
  const { requestedFlatRole, flatEntityMaps } = buildRequestedRoleFixture();

  return planMarketplaceApplicationRoleMoves({
    flatApplication: {
      universalIdentifier: APPLICATION,
      requestedRoleId: requestedFlatRole.id,
    },
    workspaceCustomApplicationUniversalIdentifier: WORKSPACE_CUSTOM_APPLICATION,
    workspaceDefaultRoleId,
    pendingInvitations,
    flatEntityMaps: withFlatRoles(flatEntityMaps, [
      { ...requestedFlatRole, ...requestedRoleOverrides },
      ...extraFlatRoles,
    ]),
    ...buildRoleTargetAndAgentMaps({
      flatRoleTargets,
      agents: [
        {
          universalIdentifier: 'own-agent',
          applicationUniversalIdentifier: APPLICATION,
        },
        {
          universalIdentifier: 'custom-agent',
          applicationUniversalIdentifier: WORKSPACE_CUSTOM_APPLICATION,
        },
      ],
    }),
    generateId: () => 'clone-role-id',
    now: NOW,
  });
};

describe('planMarketplaceApplicationRoleMoves', () => {
  it('clones a requested role held from outside the application and moves every outside holder', () => {
    const [move] = plan();

    expect(move.clone?.role.universalIdentifier).toBe(
      CLONE_ROLE_UNIVERSAL_IDENTIFIER,
    );
    expect(
      move.holderFlatRoleTargets.map(
        ({ universalIdentifier }) => universalIdentifier,
      ),
    ).toEqual(['member', 'api-key', 'webhook', 'custom-agent']);
  });

  it('leaves a role only the application own agents hold', () => {
    expect(plan({ flatRoleTargets: [OWN_AGENT_TARGET] })).toEqual([]);
  });

  it('clones a role that is the workspace default role or carried by an invitation, assignable to users', () => {
    const [move] = plan({
      flatRoleTargets: [OWN_AGENT_TARGET],
      workspaceDefaultRoleId: 'requested-role-id',
      pendingInvitations: [
        { id: 'invitation-id', roleId: 'requested-role-id' },
        { id: 'other-invitation-id', roleId: 'member-role-id' },
      ],
      requestedRoleOverrides: {
        canBeAssignedToUsers: false,
        canBeAssignedToApiKeys: false,
      },
    });

    expect(move).toMatchObject({
      isWorkspaceDefaultRole: true,
      invitationIds: ['invitation-id'],
    });
    expect(move.clone?.role).toMatchObject({
      canBeAssignedToUsers: true,
      canBeAssignedToApiKeys: false,
    });
  });

  it('makes the clone accept its holders when the original flags are already off', () => {
    const [move] = plan({
      requestedRoleOverrides: {
        canBeAssignedToUsers: false,
        canBeAssignedToApiKeys: false,
        canBeAssignedToAgents: false,
      },
    });

    expect(move.clone?.role).toMatchObject({
      canBeAssignedToUsers: true,
      canBeAssignedToApiKeys: true,
      canBeAssignedToAgents: true,
    });
  });

  it('reuses a clone created by an earlier run', () => {
    const existingClone = buildFlatRole({
      id: 'existing-clone-id',
      universalIdentifier: CLONE_ROLE_UNIVERSAL_IDENTIFIER,
      applicationUniversalIdentifier: WORKSPACE_CUSTOM_APPLICATION,
    });

    const [move] = plan({ extraFlatRoles: [existingClone] });

    expect(move).toMatchObject({
      clone: undefined,
      cloneRoleId: 'existing-clone-id',
      cloneRoleUniversalIdentifier: CLONE_ROLE_UNIVERSAL_IDENTIFIER,
    });
  });
});

describe('buildMarketplaceApplicationRoleMoveOperations', () => {
  it('creates the clone with its rows and moves the holders, all as the custom application', () => {
    const { operations, summary } =
      buildMarketplaceApplicationRoleMoveOperations({
        moves: plan(),
        now: NOW,
      });

    expect(operations.role?.flatEntityToCreate).toHaveLength(1);
    expect(
      operations.roleTarget?.flatEntityToUpdate.map(
        ({ roleUniversalIdentifier }) => roleUniversalIdentifier,
      ),
    ).toEqual(Array(4).fill(CLONE_ROLE_UNIVERSAL_IDENTIFIER));
    expect(operations.rowLevelPermissionRule?.flatEntityToCreate).toHaveLength(
      2,
    );
    expect(operations.agentChatChannelRole?.flatEntityToCreate).toHaveLength(1);
    expect(
      Object.values(operations).every(
        (operation) => (operation?.flatEntityToDelete.length ?? 0) === 0,
      ),
    ).toBe(true);

    expect(summary).toEqual({
      rolesCloned: 1,
      channelAccessesCopied: 1,
      membersMoved: 1,
      apiKeysMoved: 1,
      webhooksMoved: 1,
      agentsMoved: 1,
      defaultRolesMoved: 0,
      invitationsRepointed: 0,
    });
  });
});
