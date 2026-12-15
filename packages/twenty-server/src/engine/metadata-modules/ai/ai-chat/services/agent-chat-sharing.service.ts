import { AgentChatThreadAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread-access.service';
import { AgentChatThreadConversationType } from 'twenty-shared/ai';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { AuthException } from 'src/engine/core-modules/auth/auth.exception';
import { randomUUID } from 'node:crypto';
import { hasAgentChatThreadChannelField } from 'src/engine/metadata-modules/ai/ai-chat/utils/has-agent-chat-thread-channel-field.util';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Any, In, IsNull, Not, Repository } from 'typeorm';

import { PermissionFlagType } from 'twenty-shared/constants';
import { type ObjectRecordsOperationType } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { isApplicationAuthContext } from 'src/engine/core-modules/auth/guards/is-application-auth-context.guard';
import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type AgentInboxCallerAuthContext } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-inbox-caller-auth-context.type';
import { UserWorkspaceAuthContextService } from 'src/engine/core-modules/user-workspace/services/user-workspace-auth-context.service';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { type AgentChatThreadAccessArgs } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-access-args.type';
import { type AgentChatThreadParticipantRow } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-participant-row.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { findAgentChatFlatObjectMetadata } from 'src/engine/metadata-modules/ai/ai-chat/utils/find-agent-chat-flat-object-metadata.util';
import { AgentChatChannelEntity } from 'src/engine/metadata-modules/agent-chat-channel/entities/agent-chat-channel.entity';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { lockAgentChatChannelForThreadWriteOrThrow } from 'src/engine/metadata-modules/ai/ai-chat/utils/lock-agent-chat-channel-for-thread-write-or-throw.util';
import { throwAgentChatThreadNotFound } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-agent-chat-thread-not-found.util';
import { AgentMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-message-role.enum';
import { AgentChatThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread.workspace-entity';
import { AgentMessageWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-message.workspace-entity';
import { InjectAgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import { AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { type WorkspaceTransactionScope } from 'src/engine/twenty-orm/types/workspace-transaction-scope.type';
import { getWorkspaceContext } from 'src/engine/twenty-orm/storage/orm-workspace-context.storage';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { isPermissionFlagGrantedToFlatRole } from 'src/engine/metadata-modules/flat-role/utils/is-permission-flag-granted-to-flat-role.util';
import { RecordPermissionsReadService } from 'src/engine/permissions/record-permissions-read.service';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { RolePermissionsService } from 'src/engine/permissions/role-permissions.service';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class AgentChatSharingService {
  constructor(
    @InjectAgentHistoryRepository('agentChatThread')
    private readonly threadRepository: AgentHistoryRepository<AgentChatThreadWorkspaceEntity>,
    private readonly userAuthContextService: UserWorkspaceAuthContextService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly recordPermissionsReadService: RecordPermissionsReadService,
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly rolePermissionsService: RolePermissionsService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly threadAccessService: AgentChatThreadAccessService,
    @InjectWorkspaceScopedRepository(AgentChatChannelEntity)
    private readonly channelRepository: WorkspaceScopedRepository<AgentChatChannelEntity>,
    @InjectRepository(UserWorkspaceEntity)
    private readonly userWorkspaceRepository: Repository<UserWorkspaceEntity>,
    @InjectAgentHistoryRepository('agentMessage')
    private readonly agentMessageRepository: AgentHistoryRepository<AgentMessageWorkspaceEntity>,
  ) {}

  // TODO(@FelixMalfait): remove once 2.51 leaves the cross-upgrade window. Until
  // the 2.51 channels command reaches a workspace, its chats have no channel column
  async hasChannels(workspaceId: string): Promise<boolean> {
    const { flatFieldMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatFieldMetadataMaps',
      ]);

    return hasAgentChatThreadChannelField({ flatFieldMetadataMaps });
  }

  // TODO(@bosiraphael): remove once 2.54 leaves the cross-upgrade window
  async assertHasMentionResolutionOrThrow(workspaceId: string): Promise<void> {
    const { flatFieldMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatFieldMetadataMaps',
      ]);

    if (
      !isDefined(
        flatFieldMetadataMaps.byUniversalIdentifier[
          STANDARD_OBJECTS.agentChatThreadParticipant.fields.mentionsResolvedAt
            .universalIdentifier
        ],
      )
    ) {
      throw new AiException(
        'Chats are not available until this workspace finishes upgrading',
        AiExceptionCode.CHAT_UPGRADE_IN_PROGRESS,
      );
    }
  }

  async getParticipantObjectMetadataId(workspaceId: string): Promise<string> {
    return (await this.getParticipantObjectMetadata(workspaceId)).id;
  }

  async getParticipantObjectMetadata(
    workspaceId: string,
  ): Promise<FlatObjectMetadata> {
    await this.assertHasMentionResolutionOrThrow(workspaceId);

    const { flatObjectMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
      ]);

    return (
      findAgentChatFlatObjectMetadata(
        flatObjectMetadataMaps,
        'agentChatThreadParticipant',
      ) ?? throwAgentChatThreadNotFound()
    );
  }

  private async findThreadIdsApplicationParticipatesIn({
    workspaceId,
    applicationId,
    threadIds,
  }: {
    workspaceId: string;
    applicationId: string;
    threadIds: string[];
  }): Promise<Set<string>> {
    const applicationMessages = await this.agentMessageRepository.find(
      workspaceId,
      {
        select: { threadId: true },
        where: {
          threadId: In(threadIds),
          senderApplicationId: applicationId,
          senderWorkspaceMemberId: IsNull(),
        },
      },
    );

    return new Set(applicationMessages.map(({ threadId }) => threadId));
  }

  getReadableThread(args: AgentChatThreadAccessArgs) {
    return this.getThreadWithAccess({ ...args, operationType: 'read' });
  }

  async getThreadWithAccess({
    operationType,
    ...args
  }: AgentChatThreadAccessArgs & {
    operationType: ObjectRecordsOperationType;
  }) {
    const authContext = await this.getAuthContextOrThrow(args);
    const thread = await this.findThreadOrThrow(args);

    await this.assertOperationAllowedForCallerOrThrow({
      authContext,
      threadId: args.threadId,
      operationType,
    });

    return thread;
  }

  async getCallerWritableThreadOrThrow({
    authContext,
    threadId,
  }: {
    authContext: AgentInboxCallerAuthContext;
    threadId: string;
  }): Promise<AgentChatThreadWorkspaceEntity> {
    const [thread] = await this.getCallerWritableThreadsOrThrow({
      authContext,
      threadIds: [threadId],
    });

    return thread;
  }

  async getCallerWritableThreadsOrThrow({
    authContext,
    threadIds,
  }: {
    authContext: AgentInboxCallerAuthContext;
    threadIds: string[];
  }): Promise<AgentChatThreadWorkspaceEntity[]> {
    await this.assertCallerHasAiPermissionOrThrow(authContext);

    const uniqueThreadIds = [...new Set(threadIds)];

    if (!isNonEmptyArray(uniqueThreadIds)) {
      return [];
    }

    const workspaceId = authContext.workspace.id;
    const [threads, applicationParticipantThreadIds] = await Promise.all([
      this.threadRepository.find(workspaceId, {
        where: { id: In(uniqueThreadIds) },
      }),
      isApplicationAuthContext(authContext)
        ? this.findThreadIdsApplicationParticipatesIn({
            workspaceId,
            applicationId: authContext.application.id,
            threadIds: uniqueThreadIds,
          })
        : new Set<string>(),
    ]);

    if (threads.length !== uniqueThreadIds.length) {
      throwAgentChatThreadNotFound();
    }

    const threadIdsToCheck = uniqueThreadIds.filter(
      (threadId) => !applicationParticipantThreadIds.has(threadId),
    );

    if (!isNonEmptyArray(threadIdsToCheck)) {
      return threads;
    }

    const grantedThreadIds =
      await this.workspaceOrmManager.executeInWorkspaceContext(
        () =>
          this.findThreadIdsGrantedForOperation({
            threadIds: threadIdsToCheck,
            operationType: 'update',
          }),
        authContext,
      );

    if (grantedThreadIds.size !== threadIdsToCheck.length) {
      throwAgentChatThreadNotFound();
    }

    return threads;
  }

  private async findThreadOrThrow({
    workspaceId,
    threadId,
  }: Pick<
    AgentChatThreadAccessArgs,
    'workspaceId' | 'threadId'
  >): Promise<AgentChatThreadWorkspaceEntity> {
    const thread = await this.threadRepository.findOne(workspaceId, {
      where: { id: threadId },
    });

    return thread ?? throwAgentChatThreadNotFound();
  }

  private async assertOperationAllowedForCallerOrThrow({
    authContext,
    threadId,
    operationType,
  }: {
    authContext: AgentInboxCallerAuthContext;
    threadId: string;
    operationType: ObjectRecordsOperationType;
  }): Promise<void> {
    await this.workspaceOrmManager.executeInWorkspaceContext(
      () => this.assertOperationAllowed(threadId, operationType),
      authContext,
    );
  }

  async findReadableThreadIds({
    threadIds,
    ...args
  }: Omit<AgentChatThreadAccessArgs, 'threadId'> & {
    threadIds: string[];
  }): Promise<string[]> {
    if (threadIds.length === 0) {
      return [];
    }

    return this.findCallerReadableThreadIds({
      authContext: await this.getAuthContextOrThrow(args),
      threadIds,
    });
  }

  async findCallerReadableThreadIds({
    authContext,
    threadIds,
  }: {
    authContext: AgentInboxCallerAuthContext;
    threadIds: string[];
  }): Promise<string[]> {
    return this.workspaceOrmManager.executeInWorkspaceContext(
      async () => [
        ...(await this.findThreadIdsGrantedForOperation({
          threadIds,
          operationType: 'read',
        })),
      ],
      authContext,
    );
  }

  async shareThreadWithMembers({
    memberIds,
    applicationId,
    ...args
  }: AgentChatThreadAccessArgs & {
    memberIds: string[];
  }): Promise<string[]> {
    return this.findEligibleParticipantWorkspaceMemberIds({
      ...args,
      applicationId,
      memberIds,
    });
  }

  async findEligibleParticipantWorkspaceMemberIds({
    memberIds,
    workspaceId,
    workspaceMemberId,
    applicationId,
    threadId,
    transactionScope,
  }: AgentChatThreadAccessArgs & {
    memberIds: string[];
    transactionScope?: WorkspaceTransactionScope;
  }): Promise<string[]> {
    const candidateMemberIds = [...new Set(memberIds)].filter(
      (memberId) => memberId !== workspaceMemberId,
    );

    if (!isNonEmptyArray(candidateMemberIds)) {
      return [];
    }

    await this.getAuthContextOrThrow({
      workspaceId,
      workspaceMemberId,
      applicationId,
    });

    return this.findMembersWhoCanReply({
      workspaceId,
      threadId,
      memberIds: candidateMemberIds,
      transactionScope,
    });
  }

  async findMembersWhoCanReply({
    workspaceId,
    threadId,
    memberIds,
    transactionScope,
  }: Pick<AgentChatThreadAccessArgs, 'workspaceId' | 'threadId'> & {
    memberIds: string[];
    transactionScope?: WorkspaceTransactionScope;
  }): Promise<string[]> {
    const memberIdsWithAiAccess = await this.findParticipantIdsWithAiAccess({
      workspaceId,
      memberIds,
    });

    if (memberIdsWithAiAccess.size === 0) {
      return [];
    }

    const directMessageMemberIds = await this.findDirectMessageMemberIds({
      workspaceId,
      threadId,
      transactionScope,
    });

    return memberIds.filter(
      (memberId) =>
        memberIdsWithAiAccess.has(memberId) &&
        (!isDefined(directMessageMemberIds) ||
          directMessageMemberIds.includes(memberId)),
    );
  }

  private async findDirectMessageMemberIds({
    workspaceId,
    threadId,
    transactionScope,
  }: Pick<AgentChatThreadAccessArgs, 'workspaceId' | 'threadId'> & {
    transactionScope?: WorkspaceTransactionScope;
  }): Promise<(string | null | undefined)[] | undefined> {
    const where = { id: threadId };
    const thread = isDefined(transactionScope)
      ? await transactionScope
          .getRepositoryWithoutPermissionChecks<AgentChatThreadWorkspaceEntity>(
            'inboxThread',
          )
          .findOne({ where })
      : await this.threadRepository.findOne(workspaceId, { where });

    if (!isDefined(thread)) {
      return throwAgentChatThreadNotFound();
    }

    if (
      thread.conversationType !== AgentChatThreadConversationType.DIRECT_MESSAGE
    ) {
      return undefined;
    }

    return [
      thread.directMessageFirstWorkspaceMemberId,
      thread.directMessageSecondWorkspaceMemberId,
    ];
  }

  async createThread(args: {
    workspaceId: string;
    workspaceMemberId: string;
    id?: string;
    title?: string;
    // filed under done for its owner, until activity brings it back to their inbox
    isArchived?: boolean;
    isSubscribed?: boolean;
    isAssignedToOwner?: boolean;
    // checked by the caller, as the member must be able to reach it
    channelId?: string;
    validateThread?: (args: {
      thread: AgentChatThreadWorkspaceEntity;
      transactionScope: WorkspaceTransactionScope;
    }) => Promise<void>;
  }): Promise<AgentChatThreadWorkspaceEntity> {
    const authContext = await this.getAuthContextOrThrow(args);

    await this.validateThreadCreationIsPermitted({
      authContext,
      updatedColumns: isDefined(args.title) ? ['title'] : [],
    });

    return this.workspaceOrmManager.executeTransactionInWorkspaceContext(
      async (transactionScope) => {
        if (isDefined(args.channelId)) {
          await lockAgentChatChannelForThreadWriteOrThrow({
            transactionScope,
            channelRepository: this.channelRepository,
            workspaceId: args.workspaceId,
            channelId: args.channelId,
          });
        }
        const threadRepository =
          transactionScope.getRepositoryWithoutPermissionChecks<AgentChatThreadWorkspaceEntity>(
            'inboxThread',
            { shouldSkipEventEmission: true },
          );
        const threadId = args.id ?? randomUUID();

        await threadRepository.insert({
          id: threadId,
          title: args.title ?? null,
          workspaceMemberId: authContext.workspaceMemberId,
          ...(isDefined(args.channelId) ? { channelId: args.channelId } : {}),
        });
        await this.setUpCreatedThreadsInboxState({
          transactionScope,
          workspaceId: args.workspaceId,
          workspaceMemberId: authContext.workspaceMemberId,
          threadIds: [threadId],
          isArchived: args.isArchived,
          isSubscribed: args.isSubscribed,
          isAssignedToOwner: args.isAssignedToOwner,
        });

        const createdThread =
          (await threadRepository.findOne({
            where: { id: threadId },
          })) ?? throwAgentChatThreadNotFound();

        await args.validateThread?.({
          thread: createdThread,
          transactionScope,
        });

        return createdThread;
      },
      buildSystemAuthContext(args.workspaceId),
      { lite: true },
    );
  }

  private validateThreadCreationIsPermitted({
    authContext,
    updatedColumns,
  }: {
    authContext: UserWorkspaceAuthContext;
    updatedColumns: string[];
  }): Promise<void> {
    return this.workspaceOrmManager.executeInWorkspaceContext(
      () =>
        this.workspaceOrmManager
          .getRepository('inboxThread')
          .validateWriteIsPermitted({
            operationType: 'create',
            columnsToReturn: ['id'],
            updatedColumns,
          }),
      authContext,
    );
  }

  async claimUnownedThreadForRun(
    args: AgentChatThreadAccessArgs,
  ): Promise<boolean> {
    const authContext = await this.getAuthContextOrThrow(args);

    await this.validateThreadCreationIsPermitted({
      authContext,
      updatedColumns: [],
    });

    const { workspaceId, threadId } = args;
    const { workspaceMemberId } = authContext;

    return this.workspaceOrmManager.executeTransactionInWorkspaceContext(
      async (transactionScope) => {
        const hasUserMessageFromAnotherSender = () =>
          transactionScope
            .getRepositoryWithoutPermissionChecks<AgentMessageWorkspaceEntity>(
              'inboxMessage',
              { shouldSkipEventEmission: true },
            )
            .exists({
              where: [
                {
                  threadId,
                  role: AgentMessageRole.USER,
                  senderWorkspaceMemberId: Not(workspaceMemberId),
                },
                {
                  threadId,
                  role: AgentMessageRole.USER,
                  senderWorkspaceMemberId: IsNull(),
                },
              ],
              withDeleted: true,
            });

        const hasUserMessageBeforeClaim =
          await hasUserMessageFromAnotherSender();

        if (hasUserMessageBeforeClaim) {
          return false;
        }

        const threadRepository =
          transactionScope.getRepositoryWithoutPermissionChecks<AgentChatThreadWorkspaceEntity>(
            'inboxThread',
            { shouldSkipEventEmission: true },
          );
        const { generatedMaps: claimedThreads } = await threadRepository.update(
          { id: threadId, workspaceMemberId: IsNull() },
          { workspaceMemberId },
        );

        if (!isNonEmptyArray(claimedThreads)) {
          return false;
        }

        const hasUserMessageDuringClaim =
          await hasUserMessageFromAnotherSender();

        if (hasUserMessageDuringClaim) {
          await threadRepository.update(
            { id: threadId, workspaceMemberId },
            { workspaceMemberId: null },
          );

          return false;
        }

        const claimedAt = new Date().toISOString();

        await threadRepository.update(
          { id: threadId, lastActivityAt: IsNull() },
          { lastActivityAt: claimedAt },
        );

        await transactionScope
          .getRepositoryWithoutPermissionChecks<AgentChatThreadParticipantRow>(
            'inboxThreadParticipant',
            { shouldSkipEventEmission: true },
          )
          .insert(
            {
              threadId,
              workspaceMemberId,
              lastReadAt: claimedAt,
              isSubscribed: false,
            },
            { onConflictDoNothing: true },
          );

        await this.threadAccessService.recomputeThreadsAccess({
          workspaceId,
          threadIds: [threadId],
          participantIds: [],
          transactionScope,
        });

        return true;
      },
      buildSystemAuthContext(workspaceId),
      { lite: true },
    );
  }

  // A new thread sorts by its creation and starts read in its creator's
  // inbox. Threads already set up keep their state, so an upsert of an
  // existing thread through the record API cannot reset it.
  async setUpCreatedThreadsInboxState({
    transactionScope,
    workspaceId,
    workspaceMemberId,
    threadIds,
    isArchived = false,
    isSubscribed = true,
    isAssignedToOwner = true,
  }: {
    transactionScope: WorkspaceTransactionScope;
    workspaceId: string;
    workspaceMemberId: string;
    threadIds: string[];
    isArchived?: boolean;
    isSubscribed?: boolean;
    isAssignedToOwner?: boolean;
  }): Promise<string[]> {
    const threadRepository =
      transactionScope.getRepositoryWithoutPermissionChecks<AgentChatThreadWorkspaceEntity>(
        'inboxThread',
        { shouldSkipEventEmission: true },
      );
    const participantRepository =
      transactionScope.getRepositoryWithoutPermissionChecks<AgentChatThreadParticipantRow>(
        'inboxThreadParticipant',
        { shouldSkipEventEmission: true },
      );
    const setUpAt = new Date().toISOString();

    const { generatedMaps: setUpThreads } = await threadRepository.update(
      { id: Any(threadIds), lastActivityAt: IsNull() },
      { lastActivityAt: setUpAt },
    );
    const setUpThreadIds: string[] = setUpThreads.map(({ id }) => id);

    if (!isNonEmptyArray(setUpThreadIds)) {
      return [];
    }

    if (isAssignedToOwner && isSubscribed) {
      await threadRepository.update(
        { id: Any(setUpThreadIds), workspaceMemberId, assigneeId: IsNull() },
        { assigneeId: workspaceMemberId },
      );
    }

    await participantRepository.insert(
      setUpThreadIds.map((threadId) => ({
        threadId,
        workspaceMemberId,
        lastReadAt: setUpAt,
        archivedAt: isArchived ? setUpAt : null,
        isSubscribed,
      })),
      { onConflictDoNothing: true },
    );

    await this.threadAccessService.recomputeThreadsAccess({
      workspaceId,
      threadIds: setUpThreadIds,
      participantIds: [],
      transactionScope,
    });

    return setUpThreadIds;
  }

  async restoreThreadWithAccess({
    threadBefore,
    ...args
  }: AgentChatThreadAccessArgs & {
    threadBefore: AgentChatThreadWorkspaceEntity | null;
  }): Promise<AgentChatThreadWorkspaceEntity> {
    const authContext = await this.getAuthContextOrThrow(args);
    const thread = threadBefore ?? (await this.findThreadOrThrow(args));

    await this.assertOperationAllowedForCallerOrThrow({
      authContext,
      threadId: args.threadId,
      operationType: 'softDelete',
    });

    if (!isDefined(thread.deletedAt)) {
      return thread;
    }

    const { affected: restoredThreadCount } =
      await this.workspaceOrmManager.executeInWorkspaceContext(
        () =>
          this.workspaceOrmManager
            .getRepository<AgentChatThreadWorkspaceEntity>('inboxThread', {
              shouldSkipEventEmission: true,
            })
            .restore({ id: args.threadId }),
        authContext,
      );

    if (restoredThreadCount === 0) {
      return throwAgentChatThreadNotFound();
    }

    return this.findThreadOrThrow(args);
  }

  async getAuthContextOrThrow(
    args: Omit<AgentChatThreadAccessArgs, 'threadId'>,
  ) {
    const authContext = await this.userAuthContextService
      .resolveWorkspaceMember(args)
      .catch((error: unknown) => {
        if (error instanceof AuthException) {
          return throwAgentChatThreadNotFound();
        }
        throw error;
      });

    await this.assertCallerHasAiPermissionOrThrow(authContext);

    return authContext;
  }

  async assertCallerHasAiPermissionOrThrow(
    authContext: AgentInboxCallerAuthContext,
  ): Promise<void> {
    if (
      await this.settingPermissionsService.hasPermissionFlag({
        authContext,
        permissionFlag: PermissionFlagType.AI,
      })
    ) {
      return;
    }

    throwAgentChatThreadNotFound();
  }

  // must run inside the caller's workspace context
  private async assertOperationAllowed(
    threadId: string,
    operationType: ObjectRecordsOperationType,
  ): Promise<void> {
    const grantedThreadIds = await this.findThreadIdsGrantedForOperation({
      threadIds: [threadId],
      operationType,
    });
    if (grantedThreadIds.size !== 1) {
      throwAgentChatThreadNotFound();
    }
  }

  // must run inside the caller's workspace context, whose principals are already preloaded
  private findThreadIdsGrantedForOperation({
    threadIds,
    operationType,
  }: {
    threadIds: string[];
    operationType: ObjectRecordsOperationType;
  }): Promise<Set<string>> {
    const { permissionsPrincipals, objectIdByNameSingular } =
      getWorkspaceContext();

    return this.recordPermissionsReadService.filterGrantedRecordIds({
      principals: permissionsPrincipals,
      objectMetadataId: objectIdByNameSingular.inboxThread,
      recordIds: threadIds,
      operationType,
    });
  }

  async findParticipantIdsWithAiAccess({
    workspaceId,
    memberIds,
  }: {
    workspaceId: string;
    memberIds: string[];
  }): Promise<Set<string>> {
    const [
      roleIdsByMember,
      { flatWorkspaceMemberMaps, flatRoleMaps, flatRolePermissionFlagMaps },
    ] = await Promise.all([
      this.rolePermissionsService.findWorkspaceMemberRoleIds({
        workspaceId,
        workspaceMemberIds: memberIds,
      }),
      this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatWorkspaceMemberMaps',
        'flatRoleMaps',
        'flatRolePermissionFlagMaps',
      ]),
    ]);
    const activeUserIds = await this.findActiveUserIds({
      workspaceId,
      userIds: memberIds.flatMap((memberId) => {
        const userId = flatWorkspaceMemberMaps.byId[memberId]?.userId;

        return isDefined(userId) ? [userId] : [];
      }),
    });

    return new Set(
      memberIds.filter((memberId, index) => {
        const userId = flatWorkspaceMemberMaps.byId[memberId]?.userId;

        return (
          isDefined(userId) &&
          activeUserIds.has(userId) &&
          (roleIdsByMember[index] ?? []).some((roleId) => {
            const flatRole = findFlatEntityByIdInFlatEntityMaps({
              flatEntityId: roleId,
              flatEntityMaps: flatRoleMaps,
            });

            return (
              isDefined(flatRole) &&
              isPermissionFlagGrantedToFlatRole({
                flatRole,
                permissionFlag: PermissionFlagType.AI,
                flatRolePermissionFlagMaps,
              })
            );
          })
        );
      }),
    );
  }

  private async findActiveUserIds({
    workspaceId,
    userIds,
  }: {
    workspaceId: string;
    userIds: string[];
  }): Promise<Set<string>> {
    if (!isNonEmptyArray(userIds)) {
      return new Set();
    }

    const userWorkspaces = await this.userWorkspaceRepository.find({
      where: { workspaceId, userId: In(userIds) },
      relations: { user: true },
    });

    return new Set(
      userWorkspaces.flatMap(({ user, userId }) =>
        isDefined(user) && !user.disabled && !isDefined(user.deletedAt)
          ? [userId]
          : [],
      ),
    );
  }

  private async getThreadObjectMetadata(workspaceId: string) {
    const { flatObjectMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
      ]);

    return (
      findAgentChatFlatObjectMetadata(
        flatObjectMetadataMaps,
        'agentChatThread',
      ) ?? throwAgentChatThreadNotFound()
    );
  }
}
