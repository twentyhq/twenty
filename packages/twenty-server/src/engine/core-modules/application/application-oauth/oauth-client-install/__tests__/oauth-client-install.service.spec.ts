import { type CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { type ApplicationGrantRoleService } from 'src/engine/core-modules/application/application-grant-role/services/application-grant-role.service';
import { type OAuthClientInstallRequestEntity } from 'src/engine/core-modules/application/application-oauth/oauth-client-install/oauth-client-install-request.entity';
import { OAuthClientInstallService } from 'src/engine/core-modules/application/application-oauth/oauth-client-install/oauth-client-install.service';
import { type OAuthClientRegistrationResolverService } from 'src/engine/core-modules/application/application-oauth/oauth-client-registration/oauth-client-registration-resolver.service';
import { type ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { type ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { type ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { type SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { type WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';

const claude = {
  id: 'claude',
  sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
} as ApplicationRegistrationEntity;

const exa = {
  id: 'exa',
  sourceType: ApplicationRegistrationSourceType.NPM,
} as ApplicationRegistrationEntity;

const canConnect = ({
  applicationRegistration = claude,
  isRestricted,
  isInstalled = false,
  canManageApplications = false,
}: {
  applicationRegistration?: ApplicationRegistrationEntity | null;
  isRestricted: boolean | undefined;
  isInstalled?: boolean;
  canManageApplications?: boolean;
}) =>
  new OAuthClientInstallService(
    {} as WorkspaceScopedRepository<OAuthClientInstallRequestEntity>,
    {
      find: async () => (isInstalled ? [{ id: 'application' }] : []),
    } as unknown as WorkspaceScopedRepository<ApplicationEntity>,
    {} as ApplicationService,
    {} as ApplicationGrantRoleService,
    {} as OAuthClientRegistrationResolverService,
    {
      userWorkspaceHasPermissionFlag: async () => canManageApplications,
    } as unknown as SettingPermissionsService,
    {
      get: async () => ({ isOAuthClientInstallRestricted: isRestricted }),
    } as unknown as CoreEntityCacheService,
    {} as CacheLockService,
  ).isInstalledOrInstallableByMember({
    applicationRegistration,
    workspaceId: 'workspace',
    userWorkspaceId: 'member',
  });

describe('OAuthClientInstallService', () => {
  it.each([
    ['any app is allowed', false],
    ['the upgrade has not added the setting yet', undefined],
  ])('lets a member connect a new client when %s', async (_, isRestricted) => {
    await expect(canConnect({ isRestricted })).resolves.toBe(true);
  });

  it('refuses a new client to a member when restricted', async () => {
    await expect(canConnect({ isRestricted: true })).resolves.toBe(false);
  });

  it('refuses a client that was never registered to a member when restricted', async () => {
    await expect(
      canConnect({ applicationRegistration: null, isRestricted: true }),
    ).resolves.toBe(false);
  });

  it('keeps an installed client when restricted', async () => {
    await expect(
      canConnect({ isRestricted: true, isInstalled: true }),
    ).resolves.toBe(true);
  });

  it('lets a member who manages applications connect a new client when restricted', async () => {
    await expect(
      canConnect({ isRestricted: true, canManageApplications: true }),
    ).resolves.toBe(true);
  });

  it('never installs an app with code through a consent', async () => {
    await expect(
      canConnect({
        applicationRegistration: exa,
        isRestricted: false,
        canManageApplications: true,
      }),
    ).resolves.toBe(false);
  });
});
