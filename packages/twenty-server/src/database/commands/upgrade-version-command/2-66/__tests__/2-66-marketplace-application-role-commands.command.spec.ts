import { MoveMarketplaceApplicationRoleHoldersToClonedRolesCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-workspace-command-1796118483732-move-marketplace-application-role-holders-to-cloned-roles.command';
import { HandOverMarketplaceApplicationStandaloneRolesCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-workspace-command-1796118483733-hand-over-marketplace-application-standalone-roles.command';
import {
  APPLICATION,
  buildFlatRole,
  buildFlatRoleTarget,
  buildRequestedRoleFixture,
  buildRoleTargetAndAgentMaps,
  withFlatRoles,
  WORKSPACE_CUSTOM_APPLICATION,
} from 'src/database/commands/upgrade-version-command/2-66/utils/__tests__/marketplace-application-role.fixtures';
import { getMarketplaceApplicationRoleCloneUniversalIdentifier } from 'src/database/commands/upgrade-version-command/2-66/utils/build-marketplace-application-role-clone.util';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';

const WORKSPACE_ID = '3b8e6458-5fc1-4e63-8563-008ccddaa6db';

const buildWorkspaceCacheMaps = (
  requestedRoleOverrides: Partial<FlatRole> = {},
  { isStandaloneRoleHeld = true }: { isStandaloneRoleHeld?: boolean } = {},
) => {
  const { requestedFlatRole, flatEntityMaps } = buildRequestedRoleFixture();
  const standaloneFlatRole = buildFlatRole({
    universalIdentifier: 'standalone-role',
  });

  return {
    flatApplicationMaps: {
      byId: {
        [`${APPLICATION}-id`]: {
          id: `${APPLICATION}-id`,
          universalIdentifier: APPLICATION,
          sourceType: ApplicationRegistrationSourceType.NPM,
          requestedRoleId: requestedFlatRole.id,
          deletedAt: null,
        },
      },
    },
    ...withFlatRoles(flatEntityMaps, [
      { ...requestedFlatRole, ...requestedRoleOverrides },
      standaloneFlatRole,
    ]),
    ...buildRoleTargetAndAgentMaps({
      flatRoleTargets: [
        buildFlatRoleTarget({
          universalIdentifier: 'member',
          roleUniversalIdentifier: 'requested-role',
          userWorkspaceId: 'user-workspace-id',
        }),
        ...(isStandaloneRoleHeld
          ? [
              buildFlatRoleTarget({
                universalIdentifier: 'standalone-member',
                roleUniversalIdentifier: 'standalone-role',
                userWorkspaceId: 'other-user-workspace-id',
              }),
            ]
          : []),
      ],
      agents: [],
    }),
  };
};

const buildDependencies = (
  cacheMaps: ReturnType<typeof buildWorkspaceCacheMaps>,
) => ({
  workspaceCacheService: {
    getOrRecompute: jest.fn().mockResolvedValue(cacheMaps),
    invalidateAndRecompute: jest.fn(),
  },
  applicationService: {
    findWorkspaceTwentyStandardAndCustomApplicationOrThrow: jest
      .fn()
      .mockResolvedValue({
        workspaceCustomFlatApplication: {
          id: `${WORKSPACE_CUSTOM_APPLICATION}-id`,
          universalIdentifier: WORKSPACE_CUSTOM_APPLICATION,
        },
      }),
  },
  validateBuildAndRunService: {
    validateBuildAndRunWorkspaceMigration: jest
      .fn()
      .mockResolvedValue({ status: 'success' }),
  },
  coreEntityCacheService: { invalidate: jest.fn() },
  coreDataSource: {
    query: jest.fn<Promise<unknown[]>, [string, unknown[]?]>(async (sql) => {
      if (sql.includes('FROM core."workspace"')) {
        return [{ defaultRoleId: 'requested-role-id' }];
      }

      return sql.includes('count(*)') ? [{ count: 0 }] : [];
    }),
    transaction: jest.fn(),
  },
});

const runOptions = (dryRun: boolean) => ({
  workspaceId: WORKSPACE_ID,
  options: { dryRun },
  index: 0,
  total: 1,
});

const buildCloneCommand = (
  dependencies: ReturnType<typeof buildDependencies>,
) =>
  new MoveMarketplaceApplicationRoleHoldersToClonedRolesCommand(
    {} as never,
    dependencies.workspaceCacheService as never,
    dependencies.applicationService as never,
    dependencies.validateBuildAndRunService as never,
    dependencies.coreEntityCacheService as never,
    dependencies.coreDataSource as never,
  );

const buildHandoverCommand = (
  dependencies: ReturnType<typeof buildDependencies>,
) =>
  new HandOverMarketplaceApplicationStandaloneRolesCommand(
    {} as never,
    dependencies.workspaceCacheService as never,
    dependencies.applicationService as never,
    dependencies.coreDataSource as never,
  );

const isWrite = (sql: string) => /^\s*(UPDATE|INSERT)/.test(sql);

describe('MoveMarketplaceApplicationRoleHoldersToClonedRolesCommand', () => {
  it('validates both builds without running them, and writes nothing, on a dry run', async () => {
    const dependencies = buildDependencies(buildWorkspaceCacheMaps());

    await buildCloneCommand(dependencies).runOnWorkspace(
      runOptions(true) as never,
    );

    const buildCalls =
      dependencies.validateBuildAndRunService
        .validateBuildAndRunWorkspaceMigration.mock.calls;

    expect(
      buildCalls.map(([args]) => [
        args.applicationUniversalIdentifier,
        args.dryRun,
      ]),
    ).toEqual([
      [WORKSPACE_CUSTOM_APPLICATION, true],
      [APPLICATION, true],
    ]);
    expect(
      dependencies.coreDataSource.query.mock.calls.filter(([sql]) =>
        isWrite(sql),
      ),
    ).toEqual([]);
    expect(
      dependencies.coreEntityCacheService.invalidate,
    ).not.toHaveBeenCalled();
  });

  it('moves the workspace default role to the clone after the clone build', async () => {
    const dependencies = buildDependencies(buildWorkspaceCacheMaps());

    await buildCloneCommand(dependencies).runOnWorkspace(
      runOptions(false) as never,
    );

    expect(
      dependencies.coreDataSource.query.mock.calls.some(([sql]) =>
        sql.includes('SET "defaultRoleId"'),
      ),
    ).toBe(true);
    expect(dependencies.coreEntityCacheService.invalidate).toHaveBeenCalledWith(
      'workspaceEntity',
      WORKSPACE_ID,
    );
  });

  it('copies the record shares of the original role to the clone', async () => {
    const dependencies = buildDependencies(buildWorkspaceCacheMaps());

    await buildCloneCommand(dependencies).runOnWorkspace(
      runOptions(false) as never,
    );

    const [shareCopy] = dependencies.coreDataSource.query.mock.calls.filter(
      ([sql]) => sql.includes('INSERT INTO'),
    );
    const [shareCopySql, shareCopyParameters] = shareCopy;

    expect(shareCopySql).toContain('"recordShare"');
    expect(shareCopySql).toContain('ON CONFLICT DO NOTHING');
    expect(shareCopyParameters).toEqual([
      expect.any(String),
      'ROLE',
      'requested-role-id',
    ]);
    expect(shareCopyParameters?.[0]).not.toBe('requested-role-id');
  });

  it('copies the record shares again when an earlier run stopped after moving the holders', async () => {
    const cacheMaps = buildWorkspaceCacheMaps(
      {},
      { isStandaloneRoleHeld: false },
    );
    const existingClone = buildFlatRole({
      id: 'existing-clone-id',
      universalIdentifier:
        getMarketplaceApplicationRoleCloneUniversalIdentifier({
          originalRoleUniversalIdentifier: 'requested-role',
          workspaceCustomApplicationUniversalIdentifier:
            WORKSPACE_CUSTOM_APPLICATION,
        }),
      applicationUniversalIdentifier: WORKSPACE_CUSTOM_APPLICATION,
    });
    const { requestedFlatRole, flatEntityMaps } = buildRequestedRoleFixture();
    const dependencies = buildDependencies({
      ...cacheMaps,
      ...withFlatRoles(flatEntityMaps, [requestedFlatRole, existingClone]),
      ...buildRoleTargetAndAgentMaps({ flatRoleTargets: [], agents: [] }),
    });

    dependencies.coreDataSource.query.mockImplementation(async (sql) =>
      sql.includes('count(*)') ? [{ count: 0 }] : [],
    );

    await buildCloneCommand(dependencies).runOnWorkspace(
      runOptions(false) as never,
    );

    const [shareCopy] = dependencies.coreDataSource.query.mock.calls.filter(
      ([sql]) => sql.includes('INSERT INTO'),
    );

    expect(shareCopy?.[1]?.[0]).toBe('existing-clone-id');
  });

  it('does nothing once the roles are migrated', async () => {
    const dependencies = buildDependencies(
      buildWorkspaceCacheMaps({
        canBeAssignedToUsers: false,
        canBeAssignedToApiKeys: false,
        fieldPermissionUniversalIdentifiers: [],
        rowLevelPermissionRuleUniversalIdentifiers: [],
        rowLevelPermissionPredicateGroupUniversalIdentifiers: [],
        rowLevelPermissionPredicateUniversalIdentifiers: [],
      }),
    );

    dependencies.coreDataSource.query.mockResolvedValue([]);
    dependencies.workspaceCacheService.getOrRecompute.mockResolvedValue({
      ...buildWorkspaceCacheMaps({
        canBeAssignedToUsers: false,
        canBeAssignedToApiKeys: false,
        fieldPermissionUniversalIdentifiers: [],
        rowLevelPermissionRuleUniversalIdentifiers: [],
        rowLevelPermissionPredicateGroupUniversalIdentifiers: [],
        rowLevelPermissionPredicateUniversalIdentifiers: [],
      }),
      ...buildRoleTargetAndAgentMaps({ flatRoleTargets: [], agents: [] }),
    });

    await buildCloneCommand(dependencies).runOnWorkspace(
      runOptions(false) as never,
    );

    expect(
      dependencies.validateBuildAndRunService
        .validateBuildAndRunWorkspaceMigration,
    ).not.toHaveBeenCalled();
  });

  it('throws after the other applications when a build fails', async () => {
    const dependencies = buildDependencies(buildWorkspaceCacheMaps());

    dependencies.validateBuildAndRunService.validateBuildAndRunWorkspaceMigration.mockResolvedValue(
      { status: 'fail', report: {} },
    );

    await expect(
      buildCloneCommand(dependencies).runOnWorkspace(
        runOptions(false) as never,
      ),
    ).rejects.toThrow(APPLICATION);
  });
});

describe('HandOverMarketplaceApplicationStandaloneRolesCommand', () => {
  it('writes nothing on a dry run', async () => {
    const dependencies = buildDependencies(buildWorkspaceCacheMaps());

    await buildHandoverCommand(dependencies).runOnWorkspace(
      runOptions(true) as never,
    );

    expect(dependencies.coreDataSource.transaction).not.toHaveBeenCalled();
    expect(
      dependencies.workspaceCacheService.invalidateAndRecompute,
    ).not.toHaveBeenCalled();
  });

  it('hands over the held standalone role under a free label, then refreshes the role caches', async () => {
    const dependencies = buildDependencies(buildWorkspaceCacheMaps());
    const entityManager = { query: jest.fn() };

    dependencies.coreDataSource.transaction.mockImplementation(
      async (callback: (manager: typeof entityManager) => Promise<void>) =>
        callback(entityManager),
    );

    await buildHandoverCommand(dependencies).runOnWorkspace(
      runOptions(false) as never,
    );

    const [labelUpdate, ...rowUpdates] = entityManager.query.mock.calls;

    expect(labelUpdate[0]).toContain('SET label');
    expect(labelUpdate[1]).toEqual([
      'standalone-role copy',
      'standalone-role-id',
      WORKSPACE_ID,
    ]);
    expect(rowUpdates.map(([, [, , id]]) => id)).toEqual([
      'standalone-role-id',
    ]);
    expect(
      dependencies.workspaceCacheService.invalidateAndRecompute,
    ).toHaveBeenCalled();
  });

  it('leaves a standalone role nobody holds with the application', async () => {
    const dependencies = buildDependencies(
      buildWorkspaceCacheMaps({}, { isStandaloneRoleHeld: false }),
    );

    await buildHandoverCommand(dependencies).runOnWorkspace(
      runOptions(false) as never,
    );

    expect(dependencies.coreDataSource.transaction).not.toHaveBeenCalled();
  });

  it('does nothing once the application owns no standalone role', async () => {
    const cacheMaps = buildWorkspaceCacheMaps();
    const dependencies = buildDependencies({
      ...cacheMaps,
      ...withFlatRoles(buildRequestedRoleFixture().flatEntityMaps, [
        buildRequestedRoleFixture().requestedFlatRole,
      ]),
    });

    await buildHandoverCommand(dependencies).runOnWorkspace(
      runOptions(false) as never,
    );

    expect(dependencies.coreDataSource.transaction).not.toHaveBeenCalled();
  });
});
