import { BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import assert from 'assert';

import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { PermissionFlagType } from 'twenty-shared/constants';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { FileFolder } from 'twenty-shared/types';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';
import {
  isWorkspaceProvisioned,
  WorkspaceActivationStatus,
} from 'twenty-shared/workspace';
import { type QueryRunner, In, IsNull, Not, Repository } from 'typeorm';

import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import { type AuthContextUser } from 'src/engine/core-modules/auth/types/auth-context.type';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { USER_EMAIL_CHANGED_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/user/user-email-changed';
import { EventLogEmitterService } from 'src/engine/core-modules/event-logs/emit/event-log-emitter.service';
import { VERIFICATION_EMAIL_SENDING_THROTTLE } from 'src/engine/core-modules/email-verification/constants/verification-email-sending-throttle.constant';
import { EmailVerificationTrigger } from 'src/engine/core-modules/email-verification/email-verification.constants';
import { EmailVerificationService } from 'src/engine/core-modules/email-verification/services/email-verification.service';
import { FileUrlService } from 'src/engine/core-modules/file/file-url/file-url.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { UserInputError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { UserWorkspaceSuccessorTransferService } from 'src/engine/core-modules/user-workspace/services/user-workspace-successor-transfer.service';
import { UserWorkspaceService } from 'src/engine/core-modules/user-workspace/user-workspace.service';
import {
  UpdateWorkspaceMemberEmailJob,
  UpdateWorkspaceMemberEmailJobData,
} from 'src/engine/core-modules/user/jobs/update-workspace-member-email.job';
import { WorkspaceMemberTranspiler } from 'src/engine/core-modules/user/services/workspace-member-transpiler.service';
import { UserEntity } from 'src/engine/core-modules/user/user.entity';
import { UserExceptionCode } from 'src/engine/core-modules/user/user.exception';
import { userValidator } from 'src/engine/core-modules/user/user.validate';
import { WorkspaceService } from 'src/engine/core-modules/workspace/services/workspace.service';
import { AuthProviderEnum } from 'src/engine/core-modules/workspace/types/workspace.type';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import {
  PermissionsException,
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';
import { InboxChannelThreadDetachService } from 'src/engine/metadata-modules/ai/ai-history/services/inbox-channel-thread-detach.service';
import { InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { InjectAgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import { RoleAssignmentWriteService } from 'src/engine/permissions/role-assignment/role-assignment-write.service';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMemberWorkspaceEntity } from 'src/modules/workspace-member/standard-objects/workspace-member.workspace-entity';

// oxlint-disable-next-line twenty/inject-workspace-repository
export class UserService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(UserWorkspaceEntity)
    private readonly userWorkspaceRepository: Repository<UserWorkspaceEntity>,
    private readonly userWorkspaceSuccessorTransferService: UserWorkspaceSuccessorTransferService,
    private readonly workspaceDomainsService: WorkspaceDomainsService,
    private readonly emailVerificationService: EmailVerificationService,
    private readonly workspaceService: WorkspaceService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly roleAssignmentWriteService: RoleAssignmentWriteService,
    private readonly userWorkspaceService: UserWorkspaceService,
    @InjectMessageQueue(MessageQueue.workspaceQueue)
    private readonly workspaceQueueService: MessageQueueService,
    private readonly coreEntityCacheService: CoreEntityCacheService,
    private readonly workspaceMemberTranspiler: WorkspaceMemberTranspiler,
    private readonly fileUrlService: FileUrlService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly eventLogEmitterService: EventLogEmitterService,
    @InjectAgentHistoryRepository('inboxThread')
    private readonly inboxThreadRepository: AgentHistoryRepository<InboxThreadWorkspaceEntity>,
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly inboxChannelThreadDetachService: InboxChannelThreadDetachService,
  ) {}

  async refreshWorkspaceIfPendingOrOngoingCreation<
    TWorkspace extends Pick<WorkspaceEntity, 'id' | 'activationStatus'>,
  >(workspace: TWorkspace): Promise<TWorkspace | WorkspaceEntity> {
    const isPendingOrOngoingCreation =
      workspace.activationStatus ===
        WorkspaceActivationStatus.PENDING_CREATION ||
      workspace.activationStatus === WorkspaceActivationStatus.ONGOING_CREATION;

    if (!isPendingOrOngoingCreation) {
      return workspace;
    }

    const freshWorkspace = await this.workspaceService.findOneWorkspaceById(
      workspace.id,
    );

    return freshWorkspace ?? workspace;
  }

  async loadWorkspaceMember(
    user: Pick<AuthContextUser, 'id'>,
    workspace: Pick<WorkspaceEntity, 'id' | 'activationStatus'>,
  ) {
    // The given workspace can be a stale cache snapshot right after activateWorkspace ran on another instance (#20322)
    const refreshedWorkspace =
      await this.refreshWorkspaceIfPendingOrOngoingCreation(workspace);

    if (!isWorkspaceProvisioned(refreshedWorkspace)) {
      return null;
    }

    const authContext = buildSystemAuthContext(workspace.id);

    return this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const workspaceMemberRepository =
        this.workspaceOrmManager.getRepositoryWithoutPermissionChecks<WorkspaceMemberWorkspaceEntity>(
          'workspaceMember',
        );

      return await workspaceMemberRepository.findOne({
        where: {
          userId: user.id,
        },
      });
    }, authContext);
  }

  async loadWorkspaceMembers(
    workspace: Pick<WorkspaceEntity, 'id' | 'activationStatus'>,
    withDeleted = false,
  ) {
    // The given workspace can be a stale cache snapshot right after activateWorkspace ran on another instance (#20322)
    const refreshedWorkspace =
      await this.refreshWorkspaceIfPendingOrOngoingCreation(workspace);

    if (!isWorkspaceProvisioned(refreshedWorkspace)) {
      return [];
    }

    const authContext = buildSystemAuthContext(workspace.id);

    return this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const workspaceMemberRepository =
        this.workspaceOrmManager.getRepositoryWithoutPermissionChecks<WorkspaceMemberWorkspaceEntity>(
          'workspaceMember',
        );

      return await workspaceMemberRepository.find({
        withDeleted: withDeleted,
      });
    }, authContext);
  }

  async loadSignedAvatarUrlsByUserId({
    workspace,
    fallbackAvatarFileIdsByUserId,
  }: {
    workspace: Pick<WorkspaceEntity, 'id' | 'activationStatus'>;
    fallbackAvatarFileIdsByUserId: Map<string, string | null>;
  }): Promise<Map<string, string | null>> {
    const userIds = Array.from(fallbackAvatarFileIdsByUserId.keys());

    if (userIds.length === 0) {
      return new Map();
    }

    const workspaceMembers = await this.loadWorkspaceMembersByUserIds({
      workspace,
      userIds,
    });
    const memberByUserId = new Map(
      workspaceMembers.map((member) => [member.userId, member]),
    );

    const entries = await Promise.all(
      userIds.map(async (userId): Promise<[string, string | null]> => {
        const member = memberByUserId.get(userId);
        const memberSigned = isDefined(member)
          ? await this.workspaceMemberTranspiler.generateSignedAvatarUrl({
              workspaceId: workspace.id,
              workspaceMember: member,
            })
          : '';

        if (isNonEmptyString(memberSigned)) {
          return [userId, memberSigned];
        }

        const fallbackAvatarFileId = fallbackAvatarFileIdsByUserId.get(userId);

        if (!isDefined(fallbackAvatarFileId)) {
          return [userId, null];
        }

        return [
          userId,
          await this.fileUrlService.signFileByIdUrl({
            fileId: fallbackAvatarFileId,
            workspaceId: workspace.id,
            fileFolder: FileFolder.CorePicture,
          }),
        ];
      }),
    );

    return new Map(entries);
  }

  async loadWorkspaceMembersByUserIds({
    workspace,
    userIds,
  }: {
    workspace: Pick<WorkspaceEntity, 'id' | 'activationStatus'>;
    userIds: string[];
  }): Promise<WorkspaceMemberWorkspaceEntity[]> {
    if (!isWorkspaceProvisioned(workspace) || userIds.length === 0) {
      return [];
    }

    const authContext = buildSystemAuthContext(workspace.id);

    return this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const workspaceMemberRepository =
        this.workspaceOrmManager.getRepositoryWithoutPermissionChecks<WorkspaceMemberWorkspaceEntity>(
          'workspaceMember',
        );

      return await workspaceMemberRepository.find({
        select: ['id', 'userId', 'avatarUrl'],
        where: { userId: In(userIds) },
      });
    }, authContext);
  }

  async loadDeletedWorkspaceMembersOnly(
    workspace: Pick<WorkspaceEntity, 'id' | 'activationStatus'>,
  ) {
    if (!isWorkspaceProvisioned(workspace)) {
      return [];
    }

    const authContext = buildSystemAuthContext(workspace.id);

    return this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const workspaceMemberRepository =
        this.workspaceOrmManager.getRepositoryWithoutPermissionChecks<WorkspaceMemberWorkspaceEntity>(
          'workspaceMember',
        );

      return await workspaceMemberRepository.find({
        where: { deletedAt: Not(IsNull()) },
        withDeleted: true,
      });
    }, authContext);
  }

  // A workspace identity provider vouches for that workspace only, not for the user's other workspaces
  async canDeleteUserWithAuthProvider({
    userId,
    authProvider,
  }: {
    userId: string;
    authProvider: AuthProviderEnum | undefined;
  }): Promise<boolean> {
    if (authProvider !== AuthProviderEnum.SSO) {
      return true;
    }

    return (await this.userWorkspaceService.countUserWorkspaces(userId)) <= 1;
  }

  async deleteUser({
    userId,
    authProvider,
  }: {
    userId: string;
    authProvider: AuthProviderEnum | undefined;
  }) {
    if (!(await this.canDeleteUserWithAuthProvider({ userId, authProvider }))) {
      throw new AuthException(
        'User deletion through SSO is available only for users with a single workspace',
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
        {
          userFriendlyMessage: msg`Your account belongs to other workspaces. Leave this workspace instead, or sign in with another method to delete your account.`,
        },
      );
    }

    const user = await this.userRepository.findOne({
      where: {
        id: userId,
      },
      relations: { userWorkspaces: true },
    });

    userValidator.assertIsDefinedOrThrow(user);

    await this.workspaceService.assertNotRemovingLastServerAdminOrThrow([
      userId,
    ]);

    for (const userWorkspace of user.userWorkspaces) {
      await this.removeUserFromWorkspaceAndPotentiallyDeleteWorkspace(
        userWorkspace,
      );
    }

    await this.userRepository.softDelete({ id: userId });
    await this.coreEntityCacheService.invalidate('user', userId);

    return await this.userRepository.findOne({
      where: {
        id: userId,
      },
      withDeleted: true,
    });
  }

  async removeWorkspaceMember({
    workspaceId,
    workspaceMemberId,
    actingUserId,
    actingUserWorkspaceId,
    authContext,
    selfRemoval,
  }: {
    workspaceId: string;
    workspaceMemberId: string;
    actingUserId: string | undefined;
    actingUserWorkspaceId: string | undefined;
    authContext: WorkspaceAuthContext | undefined;
    selfRemoval: { isAllowed: true } | { isAllowed: false; refusal: Error };
  }): Promise<{
    workspaceMember: WorkspaceMemberWorkspaceEntity;
    removedUserWorkspace: UserWorkspaceEntity;
  }> {
    const workspaceMember = await this.userWorkspaceService.getWorkspaceMember({
      workspaceMemberId,
      workspaceId,
    });

    if (!isDefined(workspaceMember)) {
      throw new BadRequestException(
        'Workspace member to delete not found in workspace',
      );
    }

    const isSelfRemoval =
      isDefined(actingUserId) && workspaceMember.userId === actingUserId;

    if (isSelfRemoval && !selfRemoval.isAllowed) {
      throw selfRemoval.refusal;
    }

    const canRemoveWorkspaceMember =
      isSelfRemoval ||
      (await this.settingPermissionsService.hasPermissionFlag({
        authContext,
        permissionFlag: PermissionFlagType.WORKSPACE_MEMBERS,
      }));

    if (!canRemoveWorkspaceMember) {
      throw new PermissionsException(
        PermissionsExceptionMessage.PERMISSION_DENIED,
        PermissionsExceptionCode.PERMISSION_DENIED,
        {
          userFriendlyMessage: msg`You do not have permission to delete this user from the workspace. Please contact your workspace administrator for access.`,
        },
      );
    }

    const removedUserWorkspace =
      await this.deleteUserWorkspaceAndPotentiallyDeleteUser({
        userId: workspaceMember.userId,
        workspaceId,
        actingUserWorkspaceId,
      });

    return { workspaceMember, removedUserWorkspace };
  }

  async deleteUserWorkspaceAndPotentiallyDeleteUser({
    userId,
    workspaceId,
    actingUserWorkspaceId,
  }: {
    userId: string;
    workspaceId: string;
    actingUserWorkspaceId?: string;
  }) {
    const user = await this.userRepository.findOne({
      where: {
        id: userId,
      },
      relations: { userWorkspaces: true },
    });

    userValidator.assertIsDefinedOrThrow(user);

    const userWorkspace = user.userWorkspaces.find(
      (userWorkspace) => userWorkspace.workspaceId === workspaceId,
    );

    if (!isDefined(userWorkspace)) {
      throw new Error('User workspace not found.');
    }

    const isLastUserWorkspace = user.userWorkspaces.length === 1;

    if (isLastUserWorkspace) {
      await this.workspaceService.assertNotRemovingLastServerAdminOrThrow([
        userId,
      ]);
    }

    await this.removeUserFromWorkspaceAndPotentiallyDeleteWorkspace(
      userWorkspace,
      actingUserWorkspaceId,
    );

    if (isLastUserWorkspace) {
      await this.userRepository.softDelete(userId);
      await this.coreEntityCacheService.invalidate('user', userId);
    }

    return userWorkspace;
  }

  async removeUserFromWorkspaceAndPotentiallyDeleteWorkspace(
    userWorkspace: UserWorkspaceEntity,
    actingUserWorkspaceId?: string,
  ) {
    const workspaceId = userWorkspace.workspaceId;
    const authContext = buildSystemAuthContext(workspaceId);

    const workspaceMembers =
      await this.workspaceOrmManager.executeInWorkspaceContext(async () => {
        const workspaceMemberRepository =
          this.workspaceOrmManager.getRepositoryWithoutPermissionChecks<WorkspaceMemberWorkspaceEntity>(
            'workspaceMember',
          );

        return workspaceMemberRepository.find();
      }, authContext);

    const userWorkspaceId = userWorkspace.id;

    if (workspaceMembers.length === 1) {
      await this.workspaceService.suspendWorkspace(workspaceId);
      await this.workspaceService.deleteWorkspace(workspaceId, true);

      return;
    }

    if (workspaceMembers.length > 1) {
      try {
        await this.roleAssignmentWriteService.assertUserWorkspaceIsNotUniqueAdminOrThrow(
          {
            workspaceId,
            userWorkspaceId: userWorkspace.id,
          },
        );
      } catch (error) {
        if (
          error instanceof PermissionsException &&
          error.code === PermissionsExceptionCode.CANNOT_UNASSIGN_LAST_ADMIN
        ) {
          throw new PermissionsException(
            PermissionsExceptionMessage.CANNOT_DELETE_LAST_ADMIN_USER,
            PermissionsExceptionCode.CANNOT_DELETE_LAST_ADMIN_USER,
            {
              userFriendlyMessage: msg`Cannot delete account: you are the only admin. Assign another admin or delete the workspace(s) first.`,
            },
          );
        }
        throw error;
      }
    }

    const workspaceMember = workspaceMembers.find(
      (member: WorkspaceMemberWorkspaceEntity) =>
        member.userId === userWorkspace.userId,
    );

    assert(workspaceMember, 'WorkspaceMember not found');

    await this.userWorkspaceSuccessorTransferService.transferToSuccessor({
      removedUserWorkspace: userWorkspace,
      removedWorkspaceMemberId: workspaceMember.id,
      actingUserWorkspaceId,
    });

    await this.inboxChannelThreadDetachService.detachFromWorkspaceMember({
      workspaceId,
      workspaceMemberId: workspaceMember.id,
    });

    await this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const workspaceMemberRepository =
        this.workspaceOrmManager.getRepositoryWithoutPermissionChecks<WorkspaceMemberWorkspaceEntity>(
          'workspaceMember',
        );

      await workspaceMemberRepository.delete({
        userId: userWorkspace.userId,
      });
    }, authContext);

    await this.userWorkspaceService.deleteUserWorkspace({
      userWorkspaceId,
      workspaceId,
    });

    await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
      'flatWorkspaceMemberMaps',
    ]);

    // After the membership is gone, so a failed removal keeps the history and threads created meanwhile are cleaned.
    await this.inboxThreadRepository.delete(workspaceId, {
      workspaceMemberId: workspaceMember.id,
    });
  }

  async hasUserAccessToWorkspaceOrThrow(userId: string, workspaceId: string) {
    const user = await this.userRepository.findOne({
      where: {
        id: userId,
        userWorkspaces: {
          workspaceId,
        },
      },
      relations: { userWorkspaces: true },
    });

    userValidator.assertIsDefinedOrThrow(
      user,
      new AuthException(
        'User does not have access to this workspace',
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
        {
          userFriendlyMessage: msg`User does not have access to this workspace`,
        },
      ),
    );
  }

  async findUserByEmailOrThrow(email: string, error?: Error) {
    const user = await this.findUserByEmail(email);

    assertIsDefinedOrThrow(user, error);

    return user;
  }

  async findUserByEmail(email: string) {
    return await this.userRepository.findOne({
      where: {
        email,
      },
    });
  }

  async findUserByEmailWithWorkspaces(email: string) {
    return await this.userRepository.findOne({
      where: {
        email,
      },
      relations: { userWorkspaces: true },
    });
  }

  async findUserById(id: string) {
    return await this.userRepository.findOne({
      where: {
        id,
      },
    });
  }

  async findUserByIdOrThrow(id: string, error?: Error) {
    const user = await this.findUserById(id);

    assertIsDefinedOrThrow(user, error);

    return user;
  }

  async clearPasswordAndMarkEmailAsVerified(userId: string): Promise<void> {
    await this.userRepository.update(userId, {
      passwordHash: () => 'NULL',
      isEmailVerified: true,
    });

    await this.coreEntityCacheService.invalidate('user', userId);
  }

  async markEmailAsVerified(userId: string, queryRunner?: QueryRunner) {
    const user = await this.findUserByIdOrThrow(userId);

    user.isEmailVerified = true;

    const savedUser = queryRunner
      ? await queryRunner.manager.save(UserEntity, user)
      : await this.userRepository.save(user);

    if (!queryRunner) {
      await this.coreEntityCacheService.invalidate('user', userId);
    }

    return savedUser;
  }

  async updateEmailFromVerificationToken({
    userId,
    email,
  }: {
    userId: string;
    email: string;
  }) {
    const user = await this.findUserByIdOrThrow(userId);
    const previousEmail = user.email;

    const userWorkspaces = await this.userWorkspaceRepository.find({
      where: { userId: user.id },
      select: { workspaceId: true },
    });

    user.email = email;

    const updatedUser = await this.userRepository.save(user);

    await this.coreEntityCacheService.invalidate('user', user.id);

    await this.enqueueWorkspaceMemberEmailUpdate({
      userId: user.id,
      email,
    });

    for (const { workspaceId } of userWorkspaces) {
      void this.eventLogEmitterService
        .createContext({ workspaceId, userId: user.id })
        .insertWorkspaceEvent(USER_EMAIL_CHANGED_EVENT, {
          previousEmail,
          newEmail: email,
        });
    }

    return updatedUser;
  }

  async updateUserEmail({
    user,
    workspace,
    newEmail,
    verifyEmailRedirectPath,
  }: {
    user: AuthContextUser;
    workspace: WorkspaceEntity;
    newEmail: string;
    verifyEmailRedirectPath?: string;
  }): Promise<void> {
    const normalizedEmail = newEmail.trim().toLowerCase();

    if (normalizedEmail === user.email) {
      throw new UserInputError(
        'New email must be different from current email',
        {
          subCode: UserExceptionCode.EMAIL_UNCHANGED,
          userFriendlyMessage: msg`New email must be different from current email`,
        },
      );
    }

    const userWorkspaceCount =
      await this.userWorkspaceService.countUserWorkspaces(user.id);

    if (userWorkspaceCount > 1) {
      throw new UserInputError(
        'Email updates are available only for users with a single workspace',
        {
          subCode:
            UserExceptionCode.EMAIL_UPDATE_RESTRICTED_TO_SINGLE_WORKSPACE,
          userFriendlyMessage: msg`Email can only be updated when you belong to a single workspace.`,
        },
      );
    }

    const existingUser = await this.userRepository.findOne({
      where: { email: normalizedEmail },
    });

    if (existingUser && existingUser.id !== user.id) {
      throw new UserInputError('Email already in use', {
        subCode: UserExceptionCode.EMAIL_ALREADY_IN_USE,
        userFriendlyMessage: msg`Email already in use`,
      });
    }

    if (!this.twentyConfigService.get('IS_EMAIL_VERIFICATION_REQUIRED')) {
      await this.updateEmailFromVerificationToken({
        userId: user.id,
        email: normalizedEmail,
      });

      return;
    }

    const workspaceDomainConfig =
      this.workspaceDomainsService.getSubdomainAndCustomDomainFromWorkspaceFallbackOnDefaultSubdomain(
        workspace,
      );

    await this.emailVerificationService.assertVerificationEmailCooldownElapsedOrThrow(
      {
        userId: user.id,
      },
    );

    await this.emailVerificationService.throttleVerificationEmailSendingOrThrow(
      {
        key: user.id,
        limit: VERIFICATION_EMAIL_SENDING_THROTTLE.emailUpdatesByUserLimit,
      },
    );

    await this.emailVerificationService.throttleVerificationEmailSendingOrThrow(
      {
        key: normalizedEmail,
        limit: VERIFICATION_EMAIL_SENDING_THROTTLE.byRecipientLimit,
      },
    );

    await this.emailVerificationService.deleteExistingVerificationTokens({
      userId: user.id,
    });

    await this.emailVerificationService.sendVerificationEmail({
      userId: user.id,
      email: normalizedEmail,
      workspace: workspaceDomainConfig,
      locale: user.locale || SOURCE_LOCALE,
      verifyEmailRedirectPath,
      verificationTrigger: EmailVerificationTrigger.EMAIL_UPDATE,
    });
  }

  async enqueueWorkspaceMemberEmailUpdate(
    data: UpdateWorkspaceMemberEmailJobData,
  ) {
    await this.workspaceQueueService.add<UpdateWorkspaceMemberEmailJobData>(
      UpdateWorkspaceMemberEmailJob.name,
      data,
      {
        retryLimit: 2,
        isSystemJob: true,
      },
    );
  }
}
