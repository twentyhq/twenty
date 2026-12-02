import { findWorkspaceCustomApplicationId } from 'test/integration/metadata/suites/application-default-role/utils/find-application-default-role.util';
import { findApplicationIdByUniversalIdentifier } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-grant-role.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import {
  countRestrictions,
  findRoleByUniversalIdentifier,
  findRoleOfUserWorkspace,
  insertRestrictions,
  query,
  ROLE_CACHE_KEYS,
  withoutIds,
} from 'test/integration/upgrade/utils/marketplace-application-role-test.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import {
  getRolePermissionFlagUniversalIdentifier,
  type Manifest,
} from 'twenty-shared/application';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { v4 as uuidv4 } from 'uuid';

import { type HandOverMarketplaceApplicationStandaloneRolesCommand } from 'src/database/commands/upgrade-version-command/2-67/2-67-workspace-command-1796208411510-hand-over-marketplace-application-standalone-roles.command';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

jest.setTimeout(240000);

const WORKSPACE_ID = SEED_APPLE_WORKSPACE_ID;
const APPLICATION_UNIVERSAL_IDENTIFIER = uuidv4();
const REQUESTED_ROLE_UNIVERSAL_IDENTIFIER = uuidv4();
const STANDALONE_ROLE_UNIVERSAL_IDENTIFIER = uuidv4();
const UNHELD_STANDALONE_ROLE_UNIVERSAL_IDENTIFIER = uuidv4();
const STANDALONE_ROLE_LABEL = 'Role hand-over standalone role';

const buildStandaloneRole = (universalIdentifier: string, label: string) => ({
  universalIdentifier,
  label,
  canBeAssignedToUsers: false,
  canBeAssignedToApiKeys: false,
  canBeAssignedToAgents: true,
});

const MANIFEST: Manifest = buildBaseManifest({
  appId: APPLICATION_UNIVERSAL_IDENTIFIER,
  roleId: REQUESTED_ROLE_UNIVERSAL_IDENTIFIER,
  overrides: {
    roles: [
      {
        universalIdentifier: REQUESTED_ROLE_UNIVERSAL_IDENTIFIER,
        label: 'Role hand-over requested role',
      },
      {
        ...buildStandaloneRole(
          STANDALONE_ROLE_UNIVERSAL_IDENTIFIER,
          STANDALONE_ROLE_LABEL,
        ),
        objectPermissions: [
          {
            objectUniversalIdentifier:
              STANDARD_OBJECTS.company.universalIdentifier,
            canReadObjectRecords: true,
          },
        ],
        permissionFlagUniversalIdentifiers: [
          SystemPermissionFlag.READ_PRIVATE_CHANNELS,
        ],
      },
      buildStandaloneRole(
        UNHELD_STANDALONE_ROLE_UNIVERSAL_IDENTIFIER,
        'Role hand-over unheld standalone role',
      ),
    ],
  },
});

const findRole = (roleId: string) =>
  query<{ applicationId: string; universalIdentifier: string; label: string }>(
    `SELECT "applicationId", "universalIdentifier", label FROM core."role" WHERE id = $1`,
    [roleId],
  ).then(([role]) => role);

describe('2-67 workspace command - hand over marketplace application standalone roles (integration)', () => {
  const workspaceCacheService = () =>
    getAppProviderByClassName<WorkspaceCacheService>('WorkspaceCacheService');

  let applicationId: string;
  let workspaceCustomApplicationId: string;
  let workspaceCustomApplicationUniversalIdentifier: string;
  let standaloneRoleId: string;
  let unheldStandaloneRoleId: string;
  let initialTimRoleId: string;
  let computedPermissionsBefore: unknown;

  const runCommand = (options: { dryRun?: boolean } = {}) =>
    getAppProviderByClassName<HandOverMarketplaceApplicationStandaloneRolesCommand>(
      'HandOverMarketplaceApplicationStandaloneRolesCommand',
    ).runOnWorkspace({
      workspaceId: WORKSPACE_ID,
      options,
      index: 0,
      total: 1,
      dataSource: global.testDataSource,
    });

  const snapshotHandoverState = async () => {
    const roleIds = [standaloneRoleId, unheldStandaloneRoleId];
    const rowsOf = (tableName: string) =>
      query(
        `SELECT id, "roleId", "applicationId", "universalIdentifier" FROM core."${tableName}" WHERE "roleId" = ANY($1) ORDER BY id`,
        [roleIds],
      );

    return {
      roles: await query(
        `SELECT id, label, "applicationId", "universalIdentifier", "canBeAssignedToUsers", "canBeAssignedToApiKeys", "canBeAssignedToAgents"
         FROM core."role" WHERE id = ANY($1) ORDER BY id`,
        [roleIds],
      ),
      roleTargets: await rowsOf('roleTarget'),
      fieldPermissions: await rowsOf('fieldPermission'),
      rules: await rowsOf('rowLevelPermissionRule'),
      predicateGroups: await rowsOf('rowLevelPermissionPredicateGroup'),
      predicates: await rowsOf('rowLevelPermissionPredicate'),
      metadataVersion: await query(
        `SELECT "metadataVersion" FROM core."workspace" WHERE id = $1`,
        [WORKSPACE_ID],
      ),
    };
  };

  beforeAll(async () => {
    jest.useRealTimers();

    await setupApplicationForSync({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      name: 'Role Hand-over',
      description: 'App for testing the marketplace standalone role hand-over',
      sourcePath: 'test-marketplace-application-standalone-role-hand-over',
    });

    const { errors } = await syncApplication({
      manifest: MANIFEST,
      expectToFail: false,
    });

    expect(errors).toBeUndefined();

    applicationId = (await findApplicationIdByUniversalIdentifier({
      universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    }))!;
    workspaceCustomApplicationId = await findWorkspaceCustomApplicationId();
    [{ universalIdentifier: workspaceCustomApplicationUniversalIdentifier }] =
      await query<{ universalIdentifier: string }>(
        `SELECT "universalIdentifier" FROM core."application" WHERE id = $1`,
        [workspaceCustomApplicationId],
      );
    standaloneRoleId = (await findRoleByUniversalIdentifier(
      STANDALONE_ROLE_UNIVERSAL_IDENTIFIER,
    ))!.id;
    unheldStandaloneRoleId = (await findRoleByUniversalIdentifier(
      UNHELD_STANDALONE_ROLE_UNIVERSAL_IDENTIFIER,
    ))!.id;
    initialTimRoleId = (await findRoleOfUserWorkspace(
      USER_WORKSPACE_DATA_SEED_IDS.TIM,
    ))!;

    // The state before #30783: the role assignable to members, with a rule and a field permission
    await query(
      `UPDATE core."role" SET "canBeAssignedToUsers" = true WHERE id = $1`,
      [standaloneRoleId],
    );
    await insertRestrictions({ roleId: standaloneRoleId, applicationId });
    await workspaceCacheService().invalidateAndRecompute(WORKSPACE_ID, [
      ...ROLE_CACHE_KEYS,
    ]);

    const { errors: assignmentErrors } = await updateWorkspaceMemberRole({
      input: {
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.TIM,
        roleId: standaloneRoleId,
      },
      expectToFail: false,
    });

    expect(assignmentErrors).toBeUndefined();

    const { rolesPermissions } = await workspaceCacheService().getOrRecompute(
      WORKSPACE_ID,
      ['rolesPermissions'],
    );

    computedPermissionsBefore = withoutIds(rolesPermissions[standaloneRoleId]);
  });

  afterAll(async () => {
    await updateWorkspaceMemberRole({
      input: {
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.TIM,
        roleId: initialTimRoleId,
      },
    });
    await query(`DELETE FROM core."role" WHERE id = ANY($1)`, [
      [standaloneRoleId, unheldStandaloneRoleId],
    ]);
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    });
    await workspaceCacheService().invalidateAndRecompute(WORKSPACE_ID, [
      ...ROLE_CACHE_KEYS,
    ]);
    jest.useFakeTimers();
  });

  it('writes nothing on a dry run', async () => {
    const stateBefore = await snapshotHandoverState();

    await runCommand({ dryRun: true });

    expect(await snapshotHandoverState()).toEqual(stateBefore);
    expect(await findRole(standaloneRoleId)).toEqual({
      applicationId,
      universalIdentifier: STANDALONE_ROLE_UNIVERSAL_IDENTIFIER,
      label: STANDALONE_ROLE_LABEL,
    });
  });

  describe('once the command ran', () => {
    let metadataVersionBefore: number;

    beforeAll(async () => {
      [{ metadataVersion: metadataVersionBefore }] = await query<{
        metadataVersion: number;
      }>(`SELECT "metadataVersion" FROM core."workspace" WHERE id = $1`, [
        WORKSPACE_ID,
      ]);
      await runCommand();
    });

    it('bumps the workspace metadata version', async () => {
      expect(
        await query(
          `SELECT "metadataVersion" FROM core."workspace" WHERE id = $1`,
          [WORKSPACE_ID],
        ),
      ).toEqual([{ metadataVersion: metadataVersionBefore + 1 }]);
    });

    it('hands the held standalone role over to the custom app with its member and restrictions', async () => {
      const handedOverRole = await findRole(standaloneRoleId);

      expect(handedOverRole).toMatchObject({
        applicationId: workspaceCustomApplicationId,
        label: `${STANDALONE_ROLE_LABEL} copy`,
      });
      expect(handedOverRole.universalIdentifier).not.toBe(
        STANDALONE_ROLE_UNIVERSAL_IDENTIFIER,
      );
      expect(
        await findRoleOfUserWorkspace(USER_WORKSPACE_DATA_SEED_IDS.TIM),
      ).toBe(standaloneRoleId);
      expect(await countRestrictions(standaloneRoleId)).toEqual({
        rules: 1,
        groups: 1,
        predicates: 1,
        fieldPermissions: 1,
      });

      const rowOwners = await query<{ applicationId: string }>(
        `SELECT "applicationId" FROM core."objectPermission" WHERE "roleId" = $1
         UNION ALL SELECT "applicationId" FROM core."rolePermissionFlag" WHERE "roleId" = $1
         UNION ALL SELECT "applicationId" FROM core."rowLevelPermissionRule" WHERE "roleId" = $1
         UNION ALL SELECT "applicationId" FROM core."rowLevelPermissionPredicateGroup" WHERE "roleId" = $1
         UNION ALL SELECT "applicationId" FROM core."rowLevelPermissionPredicate" WHERE "roleId" = $1
         UNION ALL SELECT "applicationId" FROM core."fieldPermission" WHERE "roleId" = $1`,
        [standaloneRoleId],
      );

      expect(rowOwners).toHaveLength(6);
      expect(
        await query(
          `SELECT "universalIdentifier" FROM core."rolePermissionFlag" WHERE "roleId" = $1`,
          [standaloneRoleId],
        ),
      ).toEqual([
        {
          universalIdentifier: getRolePermissionFlagUniversalIdentifier({
            applicationUniversalIdentifier:
              workspaceCustomApplicationUniversalIdentifier,
            roleUniversalIdentifier: handedOverRole.universalIdentifier,
            permissionFlagUniversalIdentifier:
              SystemPermissionFlag.READ_PRIVATE_CHANNELS,
          }),
        },
      ]);
      expect(new Set(rowOwners.map((row) => row.applicationId))).toEqual(
        new Set([workspaceCustomApplicationId]),
      );

      const { rolesPermissions } = await workspaceCacheService().getOrRecompute(
        WORKSPACE_ID,
        ['rolesPermissions'],
      );

      expect(withoutIds(rolesPermissions[standaloneRoleId])).toEqual(
        computedPermissionsBefore,
      );
    });

    it('hands over a standalone role nobody holds too', async () => {
      const handedOverRole = await findRole(unheldStandaloneRoleId);

      expect(handedOverRole).toMatchObject({
        applicationId: workspaceCustomApplicationId,
        label: 'Role hand-over unheld standalone role copy',
      });
      expect(handedOverRole.universalIdentifier).not.toBe(
        UNHELD_STANDALONE_ROLE_UNIVERSAL_IDENTIFIER,
      );
    });

    it('changes nothing on a second run', async () => {
      const rolesBefore = await query(
        `SELECT * FROM core."role" WHERE "workspaceId" = $1 ORDER BY id`,
        [WORKSPACE_ID],
      );
      const stateBefore = await snapshotHandoverState();

      await runCommand();

      expect(
        await query(
          `SELECT * FROM core."role" WHERE "workspaceId" = $1 ORDER BY id`,
          [WORKSPACE_ID],
        ),
      ).toEqual(rolesBefore);
      expect(await snapshotHandoverState()).toEqual(stateBefore);
    });

    it('lets the application sync again while it still declares the roles, which it recreates for itself', async () => {
      const { errors } = await syncApplication({
        manifest: MANIFEST,
        expectToFail: false,
      });

      expect(errors).toBeUndefined();
      expect(
        await findRoleByUniversalIdentifier(
          STANDALONE_ROLE_UNIVERSAL_IDENTIFIER,
        ),
      ).toMatchObject({ label: STANDALONE_ROLE_LABEL, applicationId });
      expect((await findRole(standaloneRoleId)).applicationId).toBe(
        workspaceCustomApplicationId,
      );
    });

    it('changes nothing when run again after the application declared the roles again', async () => {
      const rolesBefore = await query(
        `SELECT * FROM core."role" WHERE "workspaceId" = $1 ORDER BY id`,
        [WORKSPACE_ID],
      );

      await runCommand();

      expect(
        await query(
          `SELECT * FROM core."role" WHERE "workspaceId" = $1 ORDER BY id`,
          [WORKSPACE_ID],
        ),
      ).toEqual(rolesBefore);
    });
  });
});
