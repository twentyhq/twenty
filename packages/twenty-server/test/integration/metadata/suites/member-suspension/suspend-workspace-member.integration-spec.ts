import { randomUUID } from 'node:crypto';
import { setTimeout } from 'node:timers/promises';

import { arrangeMemberWithPermissionFlags } from 'test/integration/graphql/utils/arrange-member-with-permission-flags.util';
import { getCurrentUser } from 'test/integration/graphql/utils/get-current-user.util';
import { setUserWorkspaceSuspendedAt } from 'test/integration/graphql/utils/set-user-workspace-suspended-at.util';
import { findSuspendedUserWorkspaces } from 'test/integration/metadata/suites/member-suspension/utils/find-suspended-user-workspaces.util';
import { reactivateWorkspaceMember } from 'test/integration/metadata/suites/member-suspension/utils/reactivate-workspace-member.util';
import { suspendWorkspaceMember } from 'test/integration/metadata/suites/member-suspension/utils/suspend-workspace-member.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import { findUserWorkspaceRoleTargets } from 'test/integration/utils/find-user-workspace-role-targets.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { PermissionFlagType } from 'twenty-shared/constants';
import {
  ConnectedAccountProvider,
  MessageChannelPendingGroupEmailsAction,
  MessageChannelSyncStage,
  MessageChannelType,
  MessageChannelVisibility,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { In } from 'typeorm';

import { type UserSessionService } from 'src/engine/core-modules/user-session/services/user-session.service';
import { UserSessionRevokedReason } from 'src/engine/core-modules/user-session/types/user-session-revoked-reason.type';
import { UserSessionEntity } from 'src/engine/core-modules/user-session/user-session.entity';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { AuthProviderEnum } from 'src/engine/core-modules/workspace/types/workspace.type';
import {
  ConnectedAccountEntity,
  type ConnectedAccountScope,
} from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { PermissionsExceptionMessage } from 'src/engine/permissions/permissions.exception';
import { type RoleAssignmentWriteService } from 'src/engine/permissions/role-assignment/role-assignment-write.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { USER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-users.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const PHIL = { workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.PHIL };
const JANE = { workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE };

let createdConnectedAccountIds: string[] = [];
let createdSessionIds: string[] = [];

const findSuspendedUserWorkspaceIds = async () => {
  const userWorkspaces = await getCoreRepository<UserWorkspaceEntity>(
    UserWorkspaceEntity,
  ).findBy({
    id: In([
      USER_WORKSPACE_DATA_SEED_IDS.JANE,
      USER_WORKSPACE_DATA_SEED_IDS.PHIL,
    ]),
  });

  return userWorkspaces
    .filter(({ suspendedAt }) => isDefined(suspendedAt))
    .map(({ id }) => id);
};

const connectMailboxOfPhil = async ({
  scope = 'USER',
}: { scope?: ConnectedAccountScope } = {}) => {
  const connectedAccount = await getCoreRepository<ConnectedAccountEntity>(
    ConnectedAccountEntity,
  ).save({
    id: randomUUID(),
    handle: 'phil.schiler@apple.dev',
    provider: ConnectedAccountProvider.IMAP_SMTP_CALDAV,
    workspaceId: SEED_APPLE_WORKSPACE_ID,
    userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.PHIL,
    connectionParameters: {},
    scope,
  });

  await getCoreRepository<MessageChannelEntity>(MessageChannelEntity).save({
    workspaceId: SEED_APPLE_WORKSPACE_ID,
    connectedAccountId: connectedAccount.id,
    handle: connectedAccount.handle,
    type: MessageChannelType.EMAIL,
    visibility: MessageChannelVisibility.SHARE_EVERYTHING,
    pendingGroupEmailsAction: MessageChannelPendingGroupEmailsAction.NONE,
    syncStage: MessageChannelSyncStage.PENDING_CONFIGURATION,
    isSyncEnabled: true,
  });

  createdConnectedAccountIds.push(connectedAccount.id);

  return connectedAccount.id;
};

const findMailbox = async (connectedAccountId: string) => {
  const connectedAccount = await getCoreRepository<ConnectedAccountEntity>(
    ConnectedAccountEntity,
  ).findOneByOrFail({ id: connectedAccountId });
  const messageChannel = await getCoreRepository<MessageChannelEntity>(
    MessageChannelEntity,
  ).findOneByOrFail({ connectedAccountId });

  return { connectedAccount, messageChannel };
};

const startSessionOfPhil = async (
  workspace: { workspaceId: string; userWorkspaceId: string } | null,
) => {
  const { session } = await getAppProviderByClassName<UserSessionService>(
    'UserSessionService',
  ).createSession({
    userId: USER_DATA_SEED_IDS.PHIL,
    authProvider: AuthProviderEnum.Password,
    ...workspace,
  });

  createdSessionIds.push(session.id);

  return session.id;
};

const findRevokedReason = async (sessionId: string) =>
  (
    await getCoreRepository<UserSessionEntity>(
      UserSessionEntity,
    ).findOneByOrFail({ id: sessionId })
  ).revokedReason;

describe('Suspend and reactivate a workspace member', () => {
  let guestRoleId: string;

  beforeAll(async () => {
    guestRoleId = (await findOneRoleByLabel({ label: 'Guest' })).id;
  });

  afterEach(async () => {
    await setUserWorkspaceSuspendedAt({
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
      suspendedAt: null,
    });
    await setUserWorkspaceSuspendedAt({
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.PHIL,
      suspendedAt: null,
    });
    await updateWorkspaceMemberRole({
      input: { ...PHIL, roleId: guestRoleId },
    });
    await getCoreRepository<ConnectedAccountEntity>(
      ConnectedAccountEntity,
    ).delete({ id: In(createdConnectedAccountIds) });
    await getCoreRepository<UserSessionEntity>(UserSessionEntity).delete({
      id: In(createdSessionIds),
    });
    createdConnectedAccountIds = [];
    createdSessionIds = [];
  });

  it('lists suspended members to callers who can manage members', async () => {
    await suspendWorkspaceMember({ input: PHIL });

    const { data } = await findSuspendedUserWorkspaces({});

    expect(data.suspendedUserWorkspaces).toEqual([
      {
        id: USER_WORKSPACE_DATA_SEED_IDS.PHIL,
        userId: USER_DATA_SEED_IDS.PHIL,
      },
    ]);

    const { errors } = await findSuspendedUserWorkspaces({
      expectToFail: true,
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    expect(errors[0].extensions.code).toBe('FORBIDDEN');
  });

  it('locks the member out, then gives the same role back on reactivation', async () => {
    const roleTargetsBefore = await findUserWorkspaceRoleTargets({
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.PHIL,
    });

    const { data: suspension } = await suspendWorkspaceMember({ input: PHIL });

    expect(suspension.suspendWorkspaceMember).toEqual({
      id: USER_WORKSPACE_DATA_SEED_IDS.PHIL,
      suspendedAt: expect.any(String),
    });

    const { errors } = await getCurrentUser({
      accessToken: APPLE_PHIL_GUEST_ACCESS_TOKEN,
      expectToFail: true,
    });

    expect(errors[0].extensions.code).toBe('UNAUTHENTICATED');

    const { data: reactivation } = await reactivateWorkspaceMember({
      input: PHIL,
    });

    expect(reactivation.reactivateWorkspaceMember.suspendedAt).toBeNull();

    const { data } = await getCurrentUser({
      accessToken: APPLE_PHIL_GUEST_ACCESS_TOKEN,
      expectToFail: false,
    });

    expect(data.currentUser.id).toBe(USER_DATA_SEED_IDS.PHIL);
    expect(
      await findUserWorkspaceRoleTargets({
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.PHIL,
      }),
    ).toEqual(roleTargetsBefore);
  });

  it('ends the sessions of this workspace only', async () => {
    const appleSessionId = await startSessionOfPhil({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.PHIL,
    });
    const workspaceAgnosticSessionId = await startSessionOfPhil(null);

    await suspendWorkspaceMember({ input: PHIL });

    expect(await findRevokedReason(appleSessionId)).toBe(
      UserSessionRevokedReason.MemberSuspended,
    );
    expect(await findRevokedReason(workspaceAgnosticSessionId)).toBeNull();
  });

  it('finishes disconnecting mailboxes when suspending again, and keeps the first date', async () => {
    const { data: first } = await suspendWorkspaceMember({ input: PHIL });
    const connectedAccountId = await connectMailboxOfPhil();

    const { data: second } = await suspendWorkspaceMember({ input: PHIL });

    expect(second.suspendWorkspaceMember.suspendedAt).toBe(
      first.suspendWorkspaceMember.suspendedAt,
    );

    await reactivateWorkspaceMember({ input: PHIL });

    const { connectedAccount, messageChannel } =
      await findMailbox(connectedAccountId);

    expect(connectedAccount.userWorkspaceId).toBe(
      USER_WORKSPACE_DATA_SEED_IDS.PHIL,
    );
    expect(connectedAccount.archivedAt).not.toBeNull();
    expect(connectedAccount.connectionParameters).toBeNull();
    expect(messageChannel.isSyncEnabled).toBe(false);
  });

  it('keeps connections shared with the whole workspace', async () => {
    const connectedAccountId = await connectMailboxOfPhil({
      scope: 'WORKSPACE',
    });

    await suspendWorkspaceMember({ input: PHIL });

    const { connectedAccount, messageChannel } =
      await findMailbox(connectedAccountId);

    expect(connectedAccount.archivedAt).toBeNull();
    expect(connectedAccount.connectionParameters).not.toBeNull();
    expect(messageChannel.isSyncEnabled).toBe(true);
  });

  it('refuses callers who cannot manage members', async () => {
    const { errors: memberErrors } = await suspendWorkspaceMember({
      input: PHIL,
      expectToFail: true,
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });
    const { errors: reactivationErrors } = await reactivateWorkspaceMember({
      input: PHIL,
      expectToFail: true,
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    expect(memberErrors[0].extensions.code).toBe('FORBIDDEN');
    expect(reactivationErrors[0].extensions.code).toBe('FORBIDDEN');
    expect(await findSuspendedUserWorkspaceIds()).toEqual([]);
  });

  it('refuses to suspend oneself or someone who is not a member', async () => {
    const { errors: selfErrors } = await suspendWorkspaceMember({
      input: JANE,
      expectToFail: true,
    });
    const { errors: unknownMemberErrors } = await suspendWorkspaceMember({
      input: { workspaceMemberId: randomUUID() },
      expectToFail: true,
    });

    expect(selfErrors[0].message).toBe(
      PermissionsExceptionMessage.CANNOT_SUSPEND_SELF,
    );
    expect(unknownMemberErrors[0].message).toBe(
      PermissionsExceptionMessage.WORKSPACE_MEMBER_NOT_FOUND,
    );
  });

  it('refuses to suspend the last active admin', async () => {
    const memberManager = await arrangeMemberWithPermissionFlags({
      permissionFlagKeys: [PermissionFlagType.WORKSPACE_MEMBERS],
    });

    const { errors } = await suspendWorkspaceMember({
      input: JANE,
      expectToFail: true,
      token: memberManager.token,
    });

    await memberManager.cleanup();

    expect(errors[0].message).toBe(
      PermissionsExceptionMessage.CANNOT_SUSPEND_LAST_ADMIN,
    );
    expect(await findSuspendedUserWorkspaceIds()).toEqual([]);
  });

  it('leaves one admin when two admins suspend each other at the same moment', async () => {
    const adminRole = await findOneRoleByLabel({ label: 'Admin' });

    await updateWorkspaceMemberRole({
      input: { ...PHIL, roleId: adminRole.id },
    });

    const roleAssignmentWriteService =
      getAppProviderByClassName<RoleAssignmentWriteService>(
        'RoleAssignmentWriteService',
      );
    const checkLastAdmin =
      roleAssignmentWriteService.assertUserWorkspaceIsNotUniqueAdminOrThrow.bind(
        roleAssignmentWriteService,
      );
    const slowLastAdminCheck = jest
      .spyOn(
        roleAssignmentWriteService,
        'assertUserWorkspaceIsNotUniqueAdminOrThrow',
      )
      .mockImplementation(async (args) => {
        await checkLastAdmin(args);
        await setTimeout(300);
      });

    const results = await Promise.allSettled([
      suspendWorkspaceMember({
        input: PHIL,
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      }),
      suspendWorkspaceMember({
        input: JANE,
        token: APPLE_PHIL_GUEST_ACCESS_TOKEN,
      }),
    ]);

    slowLastAdminCheck.mockRestore();

    expect(results.map(({ status }) => status).sort()).toEqual([
      'fulfilled',
      'rejected',
    ]);
    expect(
      String(
        results.find((result) => result.status === 'rejected')?.reason.message,
      ),
    ).toContain(PermissionsExceptionMessage.CANNOT_SUSPEND_LAST_ADMIN);
    expect(await findSuspendedUserWorkspaceIds()).toHaveLength(1);
  });
});
