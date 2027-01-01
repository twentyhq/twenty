import { isDefined } from 'twenty-shared/utils';

import { type ApplicationGrantRoleLookupService } from 'src/engine/core-modules/application/application-grant-role-lookup/services/application-grant-role-lookup.service';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { RunIdentityHolderService } from 'src/engine/core-modules/run-identity/services/run-identity-holder.service';
import { type RunIdentity } from 'src/engine/core-modules/run-identity/types/run-identity.schema';
import { type SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const CLIENT = {
  id: 'client-id',
  sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
};

const CLIENT_LIMIT = { type: 'application' as const, applicationId: CLIENT.id };

const FULL_ACCESS_ROLE = {
  canUpdateAllSettings: true,
  canAccessAllTools: true,
  canAccessAllInboxChannels: true,
  canAccessAllApplications: true,
  canReadAllObjectRecords: true,
  canCreateAllObjectRecords: true,
  canUpdateAllObjectRecords: true,
  canSoftDeleteAllObjectRecords: true,
  canDestroyAllObjectRecords: true,
  objectPermissionIds: [],
  fieldPermissionIds: [],
  roleApplicationIds: [],
  rowLevelPermissionRuleIds: [],
  rowLevelPermissionPredicateIds: [],
};

const AGENT_LIMIT = { type: 'agent' as const, agentId: 'agent-id' };

const buildIdentity = (identity: Partial<RunIdentity> = {}): RunIdentity => ({
  authority: { type: 'workspaceMember', workspaceMemberId: 'tom' },
  limits: [],
  ...identity,
});

const findHeld = ({
  identity,
  caller = {},
  canManageRoles = false,
  clientRole = FULL_ACCESS_ROLE,
}: {
  identity: RunIdentity | null;
  caller?: object;
  canManageRoles?: boolean;
  clientRole?: object;
}) =>
  new RunIdentityHolderService(
    {
      hasPermissionFlag: async () => canManageRoles,
    } as unknown as SettingPermissionsService,
    {
      getOrRecompute: async () => ({
        flatApplicationMaps: {
          byId: { [CLIENT.id]: { ...CLIENT, requestedRoleId: null } },
        },
        flatRoleMaps: {
          byUniversalIdentifier: { 'client-role': clientRole },
          universalIdentifierById: { 'client-role': 'client-role' },
        },
      }),
    } as unknown as WorkspaceCacheService,
    {
      findGrantRoleId: async () => 'client-role',
    } as unknown as ApplicationGrantRoleLookupService,
  ).findIdentityHeldByCaller({
    workspaceId: 'workspace-id',
    identity,
    authContext: {
      type: 'user',
      workspaceMemberId: 'tom',
      ...caller,
    } as WorkspaceAuthContext,
  });

const isHeld = async (args: Parameters<typeof findHeld>[0]) =>
  isDefined(await findHeld(args));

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

  it('lets an OAuth client with full access publish for its member, and keeps it as a limit', async () => {
    const caller = { application: CLIENT };

    expect(
      await findHeld({
        identity: buildIdentity({ limits: [AGENT_LIMIT] }),
        caller,
      }),
    ).toEqual(buildIdentity({ limits: [AGENT_LIMIT, CLIENT_LIMIT] }));
    expect(
      await isHeld({
        identity: buildIdentity(),
        caller: { ...caller, workspaceMemberId: 'lea' },
      }),
    ).toBe(false);
    expect(
      await isHeld({
        identity: buildIdentity(),
        caller: { ...caller, agentId: 'agent-id' },
      }),
    ).toBe(false);
  });

  it.each([
    { canUpdateAllObjectRecords: false },
    { objectPermissionIds: ['object-permission-id'] },
  ])('refuses an OAuth client an admin limited (%j)', async (limitedAccess) => {
    expect(
      await isHeld({
        identity: buildIdentity(),
        caller: { application: CLIENT },
        clientRole: { ...FULL_ACCESS_ROLE, ...limitedAccess },
      }),
    ).toBe(false);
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
