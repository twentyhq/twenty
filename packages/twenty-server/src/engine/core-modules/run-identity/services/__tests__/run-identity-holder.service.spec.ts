import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { RunIdentityHolderService } from 'src/engine/core-modules/run-identity/services/run-identity-holder.service';
import { type RunIdentity } from 'src/engine/core-modules/run-identity/types/run-identity.schema';
import { type SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';

const AGENT_LIMIT = { type: 'agent' as const, agentId: 'agent-id' };

const buildIdentity = (identity: Partial<RunIdentity> = {}): RunIdentity => ({
  authority: { type: 'workspaceMember', workspaceMemberId: 'tom' },
  limits: [],
  ...identity,
});

const isHeld = ({
  identity,
  caller = {},
  canManageRoles = false,
}: {
  identity: RunIdentity | null;
  caller?: object;
  canManageRoles?: boolean;
}) =>
  new RunIdentityHolderService({
    hasPermissionFlag: async () => canManageRoles,
  } as unknown as SettingPermissionsService).isHeldByCaller({
    identity,
    authContext: {
      type: 'user',
      workspaceMemberId: 'tom',
      ...caller,
    } as WorkspaceAuthContext,
  });

describe('RunIdentityHolderService', () => {
  it('lets a member hold their own identity, limited or not', async () => {
    expect(await isHeld({ identity: buildIdentity() })).toBe(true);
    expect(
      await isHeld({ identity: buildIdentity({ limits: [AGENT_LIMIT] }) }),
    ).toBe(true);
  });

  it('refuses the identity of someone else, even to a role manager', async () => {
    expect(
      await isHeld({
        identity: buildIdentity(),
        caller: { workspaceMemberId: 'lea' },
        canManageRoles: true,
      }),
    ).toBe(false);
  });

  it('refuses an agent the unlimited identity of the member it acts for', async () => {
    const caller = { agentId: 'agent-id' };

    expect(await isHeld({ identity: buildIdentity(), caller })).toBe(false);
    expect(
      await isHeld({
        identity: buildIdentity({ limits: [AGENT_LIMIT] }),
        caller,
      }),
    ).toBe(true);
  });

  it('leaves the role of a workflow to those who manage roles', async () => {
    const identity = buildIdentity({
      authority: { type: 'workflow', workflowId: 'workflow-id' },
    });

    expect(await isHeld({ identity })).toBe(false);
    expect(await isHeld({ identity, canManageRoles: true })).toBe(true);
  });

  it('has no holder when nobody is set', async () => {
    expect(await isHeld({ identity: null, canManageRoles: true })).toBe(false);
  });
});
