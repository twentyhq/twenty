import { randomUUID } from 'crypto';

import { sendInvitations } from 'test/integration/graphql/suites/user-session/utils/send-invitations.util';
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
import { type Manifest } from 'twenty-shared/application';
import { v4 as uuidv4 } from 'uuid';

import { type HandOverMarketplaceApplicationStandaloneRolesCommand } from 'src/database/commands/upgrade-version-command/2-67/2-67-workspace-command-1796137516104-hand-over-marketplace-application-standalone-roles.command';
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
const INVITED_STANDALONE_ROLE_UNIVERSAL_IDENTIFIER = uuidv4();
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
      buildStandaloneRole(
        STANDALONE_ROLE_UNIVERSAL_IDENTIFIER,
        STANDALONE_ROLE_LABEL,
      ),
      buildStandaloneRole(
        UNHELD_STANDALONE_ROLE_UNIVERSAL_IDENTIFIER,
        'Role hand-over unheld standalone role',
      ),
      buildStandaloneRole(
        INVITED_STANDALONE_ROLE_UNIVERSAL_IDENTIFIER,
        'Role hand-over invited standalone role',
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
  let standaloneRoleId: string;
  let invitedStandaloneRoleId: string;
  let unheldStandaloneRoleId: string;
  let invitationIds: string[] = [];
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
    const roleIds = [
      standaloneRoleId,
      invitedStandaloneRoleId,
      unheldStandaloneRoleId,
    ];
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
      invitations: await query(
        `SELECT id, context FROM core."appToken" WHERE id = ANY($1) ORDER BY id`,
        [invitationIds],
      ),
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
    standaloneRoleId = (await findRoleByUniversalIdentifier(
      STANDALONE_ROLE_UNIVERSAL_IDENTIFIER,
    ))!.id;
    invitedStandaloneRoleId = (await findRoleByUniversalIdentifier(
      INVITED_STANDALONE_ROLE_UNIVERSAL_IDENTIFIER,
    ))!.id;
    unheldStandaloneRoleId = (await findRoleByUniversalIdentifier(
      UNHELD_STANDALONE_ROLE_UNIVERSAL_IDENTIFIER,
    ))!.id;
    initialTimRoleId = (await findRoleOfUserWorkspace(
      USER_WORKSPACE_DATA_SEED_IDS.TIM,
    ))!;

    // The state before #30783: the role assignable to members, with a rule and a field permission
    await query(
      `UPDATE core."role" SET "canBeAssignedToUsers" = true WHERE id = ANY($1)`,
      [[standaloneRoleId, invitedStandaloneRoleId, unheldStandaloneRoleId]],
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

    // Only an onboarding invitation carries the invited role, only an expired one the unheld role
    for (const roleId of [invitedStandaloneRoleId, unheldStandaloneRoleId]) {
      const { errors: invitationErrors } = await sendInvitations({
        input: {
          emails: [`role-hand-over-${randomUUID()}@example.com`],
          roleId,
        },
        expectToFail: false,
      });

      expect(invitationErrors).toBeUndefined();
    }

    invitationIds = (
      await query<{ id: string }>(
        `SELECT id FROM core."appToken" WHERE "workspaceId" = $1 AND context->>'roleId' = ANY($2)`,
        [WORKSPACE_ID, [invitedStandaloneRoleId, unheldStandaloneRoleId]],
      )
    ).map(({ id }) => id);
    await query(
      `UPDATE core."appToken" SET type = 'ONBOARDING_INVITATION_TOKEN' WHERE context->>'roleId' = $1`,
      [invitedStandaloneRoleId],
    );
    await query(
      `UPDATE core."appToken" SET "expiresAt" = now() - interval '1 day' WHERE context->>'roleId' = $1`,
      [unheldStandaloneRoleId],
    );
    // What a sync leaves once the app declares these roles agent-only
    await query(
      `UPDATE core."role" SET "canBeAssignedToUsers" = false WHERE id = ANY($1)`,
      [[standaloneRoleId, invitedStandaloneRoleId]],
    );
    await workspaceCacheService().invalidateAndRecompute(WORKSPACE_ID, [
      ...ROLE_CACHE_KEYS,
    ]);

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
    await query(`DELETE FROM core."appToken" WHERE id = ANY($1)`, [
      invitationIds,
    ]);
    await query(`DELETE FROM core."role" WHERE id = ANY($1)`, [
      [standaloneRoleId, invitedStandaloneRoleId],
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
    beforeAll(async () => {
      await runCommand();
    });

    it('hands the held standalone role over to the custom app with its member and restrictions', async () => {
      const handedOverRole = await findRole(standaloneRoleId);

      expect(handedOverRole).toMatchObject({
        applicationId: workspaceCustomApplicationId,
        label: `${STANDALONE_ROLE_LABEL} copy`,
      });
      expect(
        await query(
          `SELECT "canBeAssignedToUsers" FROM core."role" WHERE id = $1`,
          [standaloneRoleId],
        ),
      ).toEqual([{ canBeAssignedToUsers: true }]);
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
        `SELECT "applicationId" FROM core."rowLevelPermissionRule" WHERE "roleId" = $1
         UNION ALL SELECT "applicationId" FROM core."rowLevelPermissionPredicateGroup" WHERE "roleId" = $1
         UNION ALL SELECT "applicationId" FROM core."rowLevelPermissionPredicate" WHERE "roleId" = $1
         UNION ALL SELECT "applicationId" FROM core."fieldPermission" WHERE "roleId" = $1`,
        [standaloneRoleId],
      );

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

    it('hands over a standalone role only an onboarding invitation carries, assignable to the members it invites', async () => {
      expect(await findRole(invitedStandaloneRoleId)).toMatchObject({
        applicationId: workspaceCustomApplicationId,
        label: 'Role hand-over invited standalone role copy',
      });
      expect(
        await query(
          `SELECT "canBeAssignedToUsers" FROM core."role" WHERE id = $1`,
          [invitedStandaloneRoleId],
        ),
      ).toEqual([{ canBeAssignedToUsers: true }]);
    });

    it('leaves a standalone role nobody holds with the application, unassignable to members and API keys, even with an expired invitation', async () => {
      expect(
        await findRoleByUniversalIdentifier(
          UNHELD_STANDALONE_ROLE_UNIVERSAL_IDENTIFIER,
        ),
      ).toMatchObject({
        label: 'Role hand-over unheld standalone role',
        applicationId,
        canBeAssignedToUsers: false,
        canBeAssignedToApiKeys: false,
        canBeAssignedToAgents: true,
      });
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

    it('lets the application sync again while it still declares the role, which it recreates for itself', async () => {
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
  });
});
