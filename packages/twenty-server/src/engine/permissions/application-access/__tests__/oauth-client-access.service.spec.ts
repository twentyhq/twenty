import { type RoleAccess } from 'twenty-shared/application';

import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { OAuthClientAccessService } from 'src/engine/permissions/application-access/oauth-client-access.service';
import { MISSING_ROLE_ACCESS } from 'src/engine/permissions/role/constants/missing-role-access.constant';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const claude = {
  universalIdentifier: 'claude',
  sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
};

const exa = {
  universalIdentifier: 'exa',
  sourceType: ApplicationRegistrationSourceType.NPM,
};

const canMemberUse = (
  application: typeof claude,
  roleAccesses: Partial<RoleAccess>[],
) => {
  const roles = roleAccesses.map((roleAccess, index) => ({
    id: `role-${index}`,
    roleAccess: { ...MISSING_ROLE_ACCESS, ...roleAccess },
  }));

  const workspaceCacheService = {
    getOrRecompute: async () => ({
      roleIdsByTarget: {
        userWorkspaceId: { member: roles.map(({ id }) => id) },
      },
      rolesAccess: Object.fromEntries(
        roles.map(({ id, roleAccess }) => [id, roleAccess]),
      ),
    }),
  } as unknown as WorkspaceCacheService;

  return new OAuthClientAccessService(
    workspaceCacheService,
  ).canMemberUseApplication({
    workspaceId: 'workspace',
    userWorkspaceId: 'member',
    application,
  });
};

const claudeAccess = (canAccessApplication: boolean): Partial<RoleAccess> => ({
  applicationAccessByUniversalIdentifier: {
    claude: { canAccessApplication, canAccessAllPermissionFlags: true },
  },
});

describe('OAuthClientAccessService', () => {
  it('allows a client to a role with all apps', async () => {
    await expect(
      canMemberUse(claude, [{ canAccessAllApplications: true }]),
    ).resolves.toBe(true);
  });

  it('refuses a client to a role without all apps', async () => {
    await expect(
      canMemberUse(claude, [{ canAccessAllApplications: false }]),
    ).resolves.toBe(false);
  });

  it('lets the setting of a client win over all apps', async () => {
    await expect(
      canMemberUse(claude, [
        { canAccessAllApplications: true, ...claudeAccess(false) },
      ]),
    ).resolves.toBe(false);
    await expect(
      canMemberUse(claude, [
        { canAccessAllApplications: false, ...claudeAccess(true) },
      ]),
    ).resolves.toBe(true);
  });

  it('allows a client as soon as one role of the member does', async () => {
    await expect(
      canMemberUse(claude, [{}, { canAccessAllApplications: true }]),
    ).resolves.toBe(true);
  });

  it('refuses a client to a member without a role', async () => {
    await expect(canMemberUse(claude, [])).resolves.toBe(false);
  });

  it('leaves an app with code to its own checks', async () => {
    await expect(canMemberUse(exa, [{}])).resolves.toBe(true);
  });
});
