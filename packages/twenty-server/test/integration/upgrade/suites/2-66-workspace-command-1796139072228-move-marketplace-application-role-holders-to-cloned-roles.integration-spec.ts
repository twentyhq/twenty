import { randomUUID } from 'crypto';

import gql from 'graphql-tag';
import { currentUser } from 'test/integration/graphql/suites/user-session/utils/current-user.util';
import { sendInvitations } from 'test/integration/graphql/suites/user-session/utils/send-invitations.util';
import { deleteUserFromWorkspace } from 'test/integration/graphql/suites/user-session/utils/delete-user-from-workspace.util';
import { signUpInWorkspaceAndGetAccessToken } from 'test/integration/graphql/utils/sign-up-in-workspace-and-get-access-token.util';
import { updateWorkspace } from 'test/integration/graphql/utils/update-workspace.util';
import { findWorkspaceCustomApplicationId } from 'test/integration/metadata/suites/application-default-role/utils/find-application-default-role.util';
import {
  findApplicationGrantRole,
  findApplicationIdByUniversalIdentifier,
  findRolePermissionSnapshot,
} from 'test/integration/metadata/suites/application-grant-role/utils/find-application-grant-role.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import {
  createWebhook,
  deleteWebhook,
} from 'test/integration/metadata/suites/utils/webhook-test.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import {
  CREATE_CHANNEL,
  DELETE_CHANNEL,
} from 'test/integration/graphql/suites/chat-channel/utils/chat-channel-test.util';
import {
  countRestrictions,
  findRoleByUniversalIdentifier,
  findRoleOfUserWorkspace,
  insertRestrictions,
  query,
  ROLE_CACHE_KEYS,
  withoutIds,
} from 'test/integration/upgrade/utils/marketplace-application-role-test.util';
import { copyChannelPermissionsToInboxChannelRoles } from 'test/integration/upgrade/utils/copy-channel-permissions-to-inbox-channel-roles.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { type Manifest } from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { v4 as uuidv4 } from 'uuid';

import { getMarketplaceApplicationRoleCloneUniversalIdentifier } from 'src/database/commands/upgrade-version-command/2-66/utils/build-marketplace-application-role-clone.util';
import { type MoveMarketplaceApplicationRoleHoldersToClonedRolesCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-workspace-command-1796139072228-move-marketplace-application-role-holders-to-cloned-roles.command';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

jest.setTimeout(240000);

const WORKSPACE_ID = SEED_APPLE_WORKSPACE_ID;
const APPLICATION_UNIVERSAL_IDENTIFIER = uuidv4();
const REQUESTED_ROLE_UNIVERSAL_IDENTIFIER = uuidv4();
const AGENT_ROLE_UNIVERSAL_IDENTIFIER = uuidv4();
const AGENT_UNIVERSAL_IDENTIFIER = uuidv4();
const COMPANY = STANDARD_OBJECTS.company;

const buildManifest = (): Manifest =>
  buildBaseManifest({
    appId: APPLICATION_UNIVERSAL_IDENTIFIER,
    roleId: REQUESTED_ROLE_UNIVERSAL_IDENTIFIER,
    overrides: {
      roles: [
        {
          universalIdentifier: REQUESTED_ROLE_UNIVERSAL_IDENTIFIER,
          label: 'Role backfill requested role',
          objectPermissions: [
            {
              objectUniversalIdentifier: COMPANY.universalIdentifier,
              canReadObjectRecords: true,
            },
          ],
        },
        {
          universalIdentifier: AGENT_ROLE_UNIVERSAL_IDENTIFIER,
          label: 'Role backfill agent role',
          canBeAssignedToAgents: true,
          canReadAllObjectRecords: true,
        },
      ],
      agents: [
        {
          universalIdentifier: AGENT_UNIVERSAL_IDENTIFIER,
          name: 'role-backfill-agent',
          label: 'Role backfill agent',
          prompt: 'You are a test agent.',
          roleUniversalIdentifier: AGENT_ROLE_UNIVERSAL_IDENTIFIER,
        },
      ],
    },
  });

const createApiKey = async (roleId: string): Promise<string> => {
  const response = await makeMetadataApiRequest({
    query: gql`
      mutation CreateApiKey($input: CreateApiKeyInput!) {
        createApiKey(input: $input) {
          id
        }
      }
    `,
    variables: {
      input: {
        name: `Role backfill ${randomUUID()}`,
        expiresAt: '2099-12-31T23:59:59Z',
        roleId,
      },
    },
  });

  expect(response.body.errors).toBeUndefined();

  return response.body.data.createApiKey.id;
};

const findRoleTargetRoleIds = async () =>
  query<{ id: string; roleId: string }>(
    `SELECT id, "roleId" FROM core."roleTarget" WHERE "workspaceId" = $1 ORDER BY id`,
    [WORKSPACE_ID],
  );

const findRuleGrants = (roleId: string) =>
  query(
    `SELECT "objectMetadataId", "canReadRecords", "canCreateRecords", "canUpdateRecords", "canSoftDeleteRecords", "canDestroyRecords"
     FROM core."rowLevelPermissionRule" WHERE "roleId" = $1 ORDER BY "objectMetadataId"`,
    [roleId],
  );

const findChannelRoleIds = async (channelId: string) =>
  (
    await query<{ roleId: string }>(
      `SELECT "roleId" FROM core."inboxChannelRole" WHERE "channelId" = $1 ORDER BY "roleId"`,
      [channelId],
    )
  ).map(({ roleId }) => roleId);

const findWorkspaceDefaultRoleId = async () => {
  const [workspace] = await query<{ defaultRoleId: string }>(
    `SELECT "defaultRoleId" FROM core."workspace" WHERE id = $1`,
    [WORKSPACE_ID],
  );

  return workspace.defaultRoleId;
};

const findRoleRowsOwnedBy = (applicationId: string) =>
  query<{ id: string }>(
    `SELECT * FROM core."role" WHERE "workspaceId" = $1 AND "applicationId" = $2 ORDER BY id`,
    [WORKSPACE_ID, applicationId],
  );

describe('2-66 workspace command - move marketplace application role holders to cloned roles (integration)', () => {
  const workspaceCacheService = () =>
    getAppProviderByClassName<WorkspaceCacheService>('WorkspaceCacheService');

  let applicationId: string;
  let workspaceCustomApplicationId: string;
  let workspaceCustomApplicationUniversalIdentifier: string;
  let roleIds: { requested: string; agent: string };
  let initialRoleIds: Record<'workspaceDefault' | 'jony' | 'phil', string>;
  let apiKeyIds: string[] = [];
  let invitationIds: Record<'pending' | 'onboarding' | 'expired', string>;
  const webhookIds: string[] = [];
  let channelId: string;
  let computedPermissionsBefore: Record<string, unknown>;
  let restrictionSnapshotsBefore: Record<string, unknown>;

  const runCommand = (options: { dryRun?: boolean } = {}) =>
    getAppProviderByClassName<MoveMarketplaceApplicationRoleHoldersToClonedRolesCommand>(
      'MoveMarketplaceApplicationRoleHoldersToClonedRolesCommand',
    ).runOnWorkspace({
      workspaceId: WORKSPACE_ID,
      options,
      index: 0,
      total: 1,
      dataSource: global.testDataSource,
    });

  const findCloneRole = (originalRoleUniversalIdentifier: string) =>
    query<{
      id: string;
      label: string;
      applicationId: string;
      canBeAssignedToUsers: boolean;
      canBeAssignedToApiKeys: boolean;
    }>(
      `SELECT id, label, "applicationId", "canBeAssignedToUsers", "canBeAssignedToApiKeys"
       FROM core."role" WHERE "workspaceId" = $1 AND "universalIdentifier" = $2`,
      [
        WORKSPACE_ID,
        getMarketplaceApplicationRoleCloneUniversalIdentifier({
          originalRoleUniversalIdentifier,
          workspaceCustomApplicationUniversalIdentifier,
        }),
      ],
    ).then(([role]) => role);

  const snapshotRestrictions = async (roleId: string) => ({
    ...(await findRolePermissionSnapshot(roleId)),
    rules: await findRuleGrants(roleId),
  });

  beforeAll(async () => {
    jest.useRealTimers();

    await setupApplicationForSync({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      name: 'Role Backfill',
      description: 'App for testing the marketplace application role backfill',
      sourcePath: 'test-marketplace-application-role-backfill',
    });

    const { errors } = await syncApplication({
      manifest: buildManifest(),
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

    roleIds = {
      requested: (await findRoleByUniversalIdentifier(
        REQUESTED_ROLE_UNIVERSAL_IDENTIFIER,
      ))!.id,
      agent: (await findRoleByUniversalIdentifier(
        AGENT_ROLE_UNIVERSAL_IDENTIFIER,
      ))!.id,
    };

    initialRoleIds = {
      workspaceDefault: await findWorkspaceDefaultRoleId(),
      jony: (await findRoleOfUserWorkspace(USER_WORKSPACE_DATA_SEED_IDS.JONY))!,
      phil: (await findRoleOfUserWorkspace(USER_WORKSPACE_DATA_SEED_IDS.PHIL))!,
    };

    // The state before #30783: roles assignable to everyone, with rules and field permissions
    await query(
      `UPDATE core."role" SET "canBeAssignedToUsers" = true, "canBeAssignedToApiKeys" = true WHERE id = ANY($1)`,
      [Object.values(roleIds)],
    );

    for (const roleId of Object.values(roleIds)) {
      await insertRestrictions({ roleId, applicationId });
    }

    await workspaceCacheService().invalidateAndRecompute(WORKSPACE_ID, [
      ...ROLE_CACHE_KEYS,
    ]);

    for (const [workspaceMemberId, roleId] of [
      [WORKSPACE_MEMBER_DATA_SEED_IDS.JONY, roleIds.requested],
      [WORKSPACE_MEMBER_DATA_SEED_IDS.PHIL, roleIds.agent],
    ]) {
      const { errors: assignmentErrors } = await updateWorkspaceMemberRole({
        input: { workspaceMemberId, roleId },
        expectToFail: false,
      });

      expect(assignmentErrors).toBeUndefined();
    }

    apiKeyIds = [
      await createApiKey(roleIds.requested),
      await createApiKey(roleIds.agent),
    ];

    for (const roleId of [roleIds.requested, roleIds.agent]) {
      const response = await createWebhook({
        input: {
          targetUrl: `https://example.com/role-backfill-${randomUUID()}`,
          operations: ['*.created'],
          roleId,
        },
      });

      expect(response.body.errors).toBeUndefined();
      webhookIds.push(response.body.data.createWebhook.id);
    }

    const invitationEmails = {
      pending: `role-backfill-${randomUUID()}@example.com`,
      onboarding: `role-backfill-${randomUUID()}@example.com`,
      expired: `role-backfill-${randomUUID()}@example.com`,
    };
    const { errors: invitationErrors } = await sendInvitations({
      input: {
        emails: Object.values(invitationEmails),
        roleId: roleIds.requested,
      },
      expectToFail: false,
    });

    expect(invitationErrors).toBeUndefined();

    const invitations = await query<{ id: string; email: string }>(
      `SELECT id, context->>'email' AS email FROM core."appToken" WHERE "workspaceId" = $1 AND context->>'email' = ANY($2)`,
      [WORKSPACE_ID, Object.values(invitationEmails)],
    );
    const findInvitationId = (email: string) =>
      invitations.find((invitation) => invitation.email === email)!.id;

    invitationIds = {
      pending: findInvitationId(invitationEmails.pending),
      onboarding: findInvitationId(invitationEmails.onboarding),
      expired: findInvitationId(invitationEmails.expired),
    };
    await query(
      `UPDATE core."appToken" SET type = 'ONBOARDING_INVITATION_TOKEN' WHERE id = $1`,
      [invitationIds.onboarding],
    );
    await query(
      `UPDATE core."appToken" SET "expiresAt" = now() - interval '1 day' WHERE id = $1`,
      [invitationIds.expired],
    );

    const channelResponse = await makeMetadataApiRequest({
      query: CREATE_CHANNEL,
      variables: {
        input: {
          name: `Role backfill ${randomUUID()}`,
          roleIds: [roleIds.requested],
        },
      },
    });

    expect(channelResponse.body.errors).toBeUndefined();
    channelId = channelResponse.body.data.createAgentChatChannel.id;
    await copyChannelPermissionsToInboxChannelRoles();
    // Permissions on one item did not exist yet when this command shipped
    await query(
      `DELETE FROM core."rolePermissionFlag" WHERE "inboxChannelId" = $1`,
      [channelId],
    );

    await query(
      `UPDATE core."workspace" SET "defaultRoleId" = $1 WHERE id = $2`,
      [roleIds.requested, WORKSPACE_ID],
    );
    // What an app sync since #30783 leaves: the requested role agent-only while it is still the default role
    await query(
      `UPDATE core."role" SET "canBeAssignedToUsers" = false, "canBeAssignedToApiKeys" = false WHERE id = $1`,
      [roleIds.requested],
    );
    await workspaceCacheService().invalidateAndRecompute(WORKSPACE_ID, [
      ...ROLE_CACHE_KEYS,
      'flatAgentChatChannelRoleMaps',
    ]);

    const { rolesPermissions } = await workspaceCacheService().getOrRecompute(
      WORKSPACE_ID,
      ['rolesPermissions'],
    );

    computedPermissionsBefore = {
      requested: withoutIds(rolesPermissions[roleIds.requested]),
      agent: withoutIds(rolesPermissions[roleIds.agent]),
    };
    restrictionSnapshotsBefore = {
      requested: await snapshotRestrictions(roleIds.requested),
      agent: await snapshotRestrictions(roleIds.agent),
    };
  });

  afterAll(async () => {
    for (const [workspaceMemberId, roleId] of [
      [WORKSPACE_MEMBER_DATA_SEED_IDS.JONY, initialRoleIds.jony],
      [WORKSPACE_MEMBER_DATA_SEED_IDS.PHIL, initialRoleIds.phil],
    ]) {
      await updateWorkspaceMemberRole({ input: { workspaceMemberId, roleId } });
    }

    for (const webhookId of webhookIds) {
      await deleteWebhook({ id: webhookId });
    }

    await makeMetadataApiRequest({
      query: DELETE_CHANNEL,
      variables: { channelId },
    });

    await query(`DELETE FROM core."apiKey" WHERE id = ANY($1)`, [apiKeyIds]);
    await query(`DELETE FROM core."appToken" WHERE id = ANY($1)`, [
      Object.values(invitationIds),
    ]);
    await query(
      `UPDATE core."workspace" SET "defaultRoleId" = $1 WHERE id = $2`,
      [initialRoleIds.workspaceDefault, WORKSPACE_ID],
    );
    await query(
      `DELETE FROM core."role" WHERE "workspaceId" = $1 AND label LIKE 'Role backfill % copy'`,
      [WORKSPACE_ID],
    );
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    });
    await workspaceCacheService().invalidateAndRecompute(WORKSPACE_ID, [
      ...ROLE_CACHE_KEYS,
    ]);
    jest.useFakeTimers();
  });

  it('writes nothing on a dry run', async () => {
    const roleTargetsBefore = await findRoleTargetRoleIds();

    await runCommand({ dryRun: true });

    expect(await findRoleTargetRoleIds()).toEqual(roleTargetsBefore);
    expect(await findWorkspaceDefaultRoleId()).toBe(roleIds.requested);
    expect(
      await findCloneRole(REQUESTED_ROLE_UNIVERSAL_IDENTIFIER),
    ).toBeUndefined();
    expect(await findChannelRoleIds(channelId)).toEqual([roleIds.requested]);
    expect(await countRestrictions(roleIds.requested)).toEqual({
      rules: 1,
      groups: 1,
      predicates: 1,
      fieldPermissions: 1,
    });
  });

  describe('once the command ran', () => {
    let rolesOwnedByCustomAppBefore: unknown[];
    let rolesOwnedByStandardBefore: unknown[];
    let grantBefore: unknown;

    beforeAll(async () => {
      const twentyStandardApplicationId =
        (await findApplicationIdByUniversalIdentifier({
          universalIdentifier: TWENTY_STANDARD_APPLICATION.universalIdentifier,
        }))!;

      rolesOwnedByCustomAppBefore = await findRoleRowsOwnedBy(
        workspaceCustomApplicationId,
      );
      rolesOwnedByStandardBefore = await findRoleRowsOwnedBy(
        twentyStandardApplicationId,
      );
      grantBefore = await findApplicationGrantRole({
        applicationId,
        workspaceId: WORKSPACE_ID,
      });

      await runCommand();
    });

    it('moves every holder of the requested and agent roles to a clone with the same computed permissions', async () => {
      const { rolesPermissions } = await workspaceCacheService().getOrRecompute(
        WORKSPACE_ID,
        ['rolesPermissions'],
      );

      for (const [kind, originalRoleUniversalIdentifier, userWorkspaceId] of [
        [
          'requested',
          REQUESTED_ROLE_UNIVERSAL_IDENTIFIER,
          USER_WORKSPACE_DATA_SEED_IDS.JONY,
        ],
        [
          'agent',
          AGENT_ROLE_UNIVERSAL_IDENTIFIER,
          USER_WORKSPACE_DATA_SEED_IDS.PHIL,
        ],
      ] as const) {
        const clone = await findCloneRole(originalRoleUniversalIdentifier);

        expect(clone).toMatchObject({
          label: `Role backfill ${kind} role copy`,
          applicationId: workspaceCustomApplicationId,
          canBeAssignedToUsers: true,
          canBeAssignedToApiKeys: true,
        });
        expect(withoutIds(rolesPermissions[clone.id])).toEqual(
          computedPermissionsBefore[kind],
        );
        expect(await snapshotRestrictions(clone.id)).toEqual(
          restrictionSnapshotsBefore[kind],
        );

        const holderRoleIds = await query<{ roleId: string }>(
          `SELECT "roleId" FROM core."roleTarget"
           WHERE "userWorkspaceId" = $1 OR "apiKeyId" = $2 OR "webhookId" = $3`,
          [
            userWorkspaceId,
            apiKeyIds[kind === 'requested' ? 0 : 1],
            webhookIds[kind === 'requested' ? 0 : 1],
          ],
        );

        expect(holderRoleIds.map(({ roleId }) => roleId)).toEqual(
          expect.arrayContaining([clone.id]),
        );
        expect(holderRoleIds.map(({ roleId }) => roleId)).not.toContain(
          roleIds[kind],
        );
      }
    });

    it('opens the original inbox channels to the clone too', async () => {
      const clone = await findCloneRole(REQUESTED_ROLE_UNIVERSAL_IDENTIFIER);

      expect((await findChannelRoleIds(channelId)).sort()).toEqual(
        [clone.id, roleIds.requested].sort(),
      );
    });

    it('keeps the application own agent on the original agent role', async () => {
      const [roleTarget] = await query<{ roleId: string }>(
        `SELECT "roleTarget"."roleId" FROM core."roleTarget" AS "roleTarget"
         JOIN core."agent" AS agent ON agent.id = "roleTarget"."agentId"
         WHERE agent."universalIdentifier" = $1 AND agent."workspaceId" = $2`,
        [AGENT_UNIVERSAL_IDENTIFIER, WORKSPACE_ID],
      );

      expect(roleTarget.roleId).toBe(roleIds.agent);
    });

    it('repoints pending invitations to the clone, onboarding ones included, and leaves expired ones', async () => {
      const cloneRoleId = (
        await findCloneRole(REQUESTED_ROLE_UNIVERSAL_IDENTIFIER)
      ).id;
      const invitationRoleIds = await query<{ id: string; roleId: string }>(
        `SELECT id, context->>'roleId' AS "roleId" FROM core."appToken" WHERE id = ANY($1)`,
        [Object.values(invitationIds)],
      );

      expect(
        Object.fromEntries(
          invitationRoleIds.map(({ id, roleId }) => [id, roleId]),
        ),
      ).toEqual({
        [invitationIds.pending]: cloneRoleId,
        [invitationIds.onboarding]: cloneRoleId,
        [invitationIds.expired]: roleIds.requested,
      });
    });

    it('moves the workspace default role to the clone, and a new member joins on it', async () => {
      const clone = await findCloneRole(REQUESTED_ROLE_UNIVERSAL_IDENTIFIER);

      expect(await findWorkspaceDefaultRoleId()).toBe(clone.id);

      const { data: workspaceData } = await currentUser({
        gqlFields: 'currentWorkspace { isPublicInviteLinkEnabled }',
      });

      try {
        const memberToken = await signUpInWorkspaceAndGetAccessToken(
          `role-backfill-${randomUUID()}@example.com`,
        );
        const { data: memberData } = await currentUser({
          token: memberToken,
          gqlFields: 'workspaceMember { id } currentUserWorkspace { id }',
        });

        expect(
          await findRoleOfUserWorkspace(
            memberData.currentUser.currentUserWorkspace!.id,
          ),
        ).toBe(clone.id);

        await deleteUserFromWorkspace({
          input: {
            workspaceMemberIdToDelete:
              memberData.currentUser.workspaceMember.id,
          },
        });
      } finally {
        await updateWorkspace({
          data: {
            isPublicInviteLinkEnabled:
              workspaceData.currentUser.currentWorkspace
                ?.isPublicInviteLinkEnabled,
          },
        });
      }
    });

    it('leaves the originals as they are until the application syncs', async () => {
      for (const roleId of [roleIds.requested, roleIds.agent]) {
        expect(await countRestrictions(roleId)).toEqual({
          rules: 1,
          groups: 1,
          predicates: 1,
          fieldPermissions: 1,
        });
      }
    });

    it('leaves the grant, the custom app roles and the twenty-standard roles untouched', async () => {
      const twentyStandardApplicationId =
        (await findApplicationIdByUniversalIdentifier({
          universalIdentifier: TWENTY_STANDARD_APPLICATION.universalIdentifier,
        }))!;
      const cloneRoleIds = new Set([
        (await findCloneRole(REQUESTED_ROLE_UNIVERSAL_IDENTIFIER)).id,
        (await findCloneRole(AGENT_ROLE_UNIVERSAL_IDENTIFIER)).id,
      ]);

      expect(
        (await findRoleRowsOwnedBy(workspaceCustomApplicationId)).filter(
          (role) => !cloneRoleIds.has(role.id),
        ),
      ).toEqual(rolesOwnedByCustomAppBefore);
      expect(await findRoleRowsOwnedBy(twentyStandardApplicationId)).toEqual(
        rolesOwnedByStandardBefore,
      );
      expect(
        await findApplicationGrantRole({
          applicationId,
          workspaceId: WORKSPACE_ID,
        }),
      ).toEqual(grantBefore);
    });

    it('changes nothing on a second run', async () => {
      const roleTargetsBefore = await findRoleTargetRoleIds();
      const channelRoleIdsBefore = await findChannelRoleIds(channelId);
      const rolesBefore = await query(
        `SELECT * FROM core."role" WHERE "workspaceId" = $1 ORDER BY id`,
        [WORKSPACE_ID],
      );

      await runCommand();

      expect(await findRoleTargetRoleIds()).toEqual(roleTargetsBefore);
      expect(await findChannelRoleIds(channelId)).toEqual(channelRoleIdsBefore);
      expect(
        await query(
          `SELECT * FROM core."role" WHERE "workspaceId" = $1 ORDER BY id`,
          [WORKSPACE_ID],
        ),
      ).toEqual(rolesBefore);
    });

    it('lets the application sync again, which cleans up the originals', async () => {
      const { errors } = await syncApplication({
        manifest: buildManifest(),
        expectToFail: false,
      });

      expect(errors).toBeUndefined();

      for (const roleId of [roleIds.requested, roleIds.agent]) {
        expect(await countRestrictions(roleId)).toEqual({
          rules: 0,
          groups: 0,
          predicates: 0,
          fieldPermissions: 0,
        });
        expect(
          await query(
            `SELECT "canBeAssignedToUsers", "canBeAssignedToApiKeys" FROM core."role" WHERE id = $1`,
            [roleId],
          ),
        ).toEqual([
          { canBeAssignedToUsers: false, canBeAssignedToApiKeys: false },
        ]);
      }
    });
  });
});
