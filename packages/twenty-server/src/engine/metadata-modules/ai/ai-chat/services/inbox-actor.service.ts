import {
  workspaceAuthContextStorage,
  withWorkspaceAuthContext,
} from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { classifyWorkspaceAuthContext } from 'src/engine/guards/utils/classify-workspace-auth-context.util';
import { Injectable } from '@nestjs/common';
import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { InboxMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/inbox-message-role.enum';
import { InboxMessageStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/inbox-message-status.enum';
import { InboxMessageWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-message.workspace-entity';
import { AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { InjectAgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import { InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { AgentTurnWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-turn.workspace-entity';
import { InboxThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread.service';
import { UserWorkspaceAuthContextService } from 'src/engine/core-modules/user-workspace/services/user-workspace-auth-context.service';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { RolePermissionsService } from 'src/engine/permissions/role-permissions.service';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type InboxSender } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-sender.type';
import { type InboxAuthorizedConversation } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-authorized-conversation.type';
import { resolveInboxMessageWorkspaceMemberIdOrThrow } from 'src/engine/metadata-modules/ai/ai-chat/utils/resolve-inbox-message-workspace-member-id-or-throw.util';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';

@Injectable()
export class InboxActorService {
  constructor(
    @InjectAgentHistoryRepository('inboxMessage')
    private readonly messages: AgentHistoryRepository<InboxMessageWorkspaceEntity>,
    @InjectAgentHistoryRepository('inboxThread')
    private readonly threads: AgentHistoryRepository<InboxThreadWorkspaceEntity>,
    @InjectAgentHistoryRepository('agentTurn')
    private readonly turns: AgentHistoryRepository<AgentTurnWorkspaceEntity>,
    private readonly threadService: InboxThreadService,
    private readonly userAuthContextService: UserWorkspaceAuthContextService,
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly rolePermissionsService: RolePermissionsService,
  ) {}

  async resolveMessage({
    workspaceId,
    threadId,
    messageId,
    turnId,
  }: {
    workspaceId: string;
    threadId: string;
    messageId?: string;
    turnId?: string;
  }) {
    if (!isDefined(messageId) && !isDefined(turnId)) {
      throw new AiException(
        'Message identity required for execution',
        AiExceptionCode.MESSAGE_NOT_FOUND,
      );
    }
    const message = await this.messages.findOne(workspaceId, {
      where: {
        threadId,
        role: InboxMessageRole.USER,
        ...(isDefined(messageId) ? { id: messageId } : { turnId }),
      },
      order: { createdAt: 'ASC', id: 'ASC' },
    });
    if (
      isDefined(messageId) &&
      (!isDefined(message) || (isDefined(turnId) && message.turnId !== turnId))
    ) {
      throw new AiException(
        'Message not found',
        AiExceptionCode.MESSAGE_NOT_FOUND,
      );
    }
    const turnStarter =
      message ??
      (isDefined(turnId)
        ? await this.findTurnStarter({ workspaceId, threadId, turnId })
        : null);
    const ownerWorkspaceMemberId = await this.loadThreadOwnerWorkspaceMemberId({
      workspaceId,
      threadId,
      message: turnStarter,
    });
    const workspaceMemberId = resolveInboxMessageWorkspaceMemberIdOrThrow({
      message: turnStarter,
      ownerWorkspaceMemberId,
    });
    const { userWorkspaceId } =
      await this.userAuthContextService.resolveWorkspaceMember({
        workspaceId,
        workspaceMemberId,
      });
    const sender: InboxSender = {
      userWorkspaceId,
      applicationId: turnStarter?.senderApplicationId ?? null,
    };
    return { message, sender };
  }

  private async findTurnStarter({
    workspaceId,
    threadId,
    turnId,
  }: {
    workspaceId: string;
    threadId: string;
    turnId: string;
  }) {
    const turn = await this.turns.findOne(workspaceId, {
      where: { id: turnId, threadId },
    });

    if (!isDefined(turn?.createdBy?.workspaceMemberId)) {
      return null;
    }

    return {
      senderWorkspaceMemberId: turn.createdBy.workspaceMemberId,
      senderApplicationId: turn.createdBy.context?.applicationId ?? null,
    };
  }

  async isToolCallFromAutomatedRun({
    workspaceId,
    threadId,
    messageId,
  }: {
    workspaceId: string;
    threadId: string;
    messageId: string;
  }): Promise<boolean> {
    const turnId = await this.findToolCallTurnId({
      workspaceId,
      threadId,
      messageId,
    });

    if (!isDefined(turnId)) {
      return false;
    }

    const turnStarter = await this.findTurnStarter({
      workspaceId,
      threadId,
      turnId,
    });

    return !isDefined(turnStarter);
  }

  private async findToolCallTurnId({
    workspaceId,
    threadId,
    messageId,
  }: {
    workspaceId: string;
    threadId: string;
    messageId: string;
  }): Promise<string | null> {
    const toolCallMessage = await this.messages.findOne(workspaceId, {
      where: { id: messageId, threadId, role: InboxMessageRole.ASSISTANT },
      select: ['turnId'],
    });

    return toolCallMessage?.turnId ?? null;
  }

  private async loadThreadOwnerWorkspaceMemberId({
    workspaceId,
    threadId,
    message,
  }: {
    workspaceId: string;
    threadId: string;
    message: Pick<
      InboxMessageWorkspaceEntity,
      'senderWorkspaceMemberId' | 'senderApplicationId'
    > | null;
  }): Promise<string | null> {
    if (isDefined(message?.senderWorkspaceMemberId)) {
      return null;
    }

    if (isDefined(message) && !isDefined(message.senderApplicationId)) {
      return null;
    }

    const thread = await this.threads.findOneOrFail(workspaceId, {
      where: { id: threadId },
    });

    return thread.workspaceMemberId;
  }

  async resolveAuthorizedConversation({
    workspaceId,
    threadId,
    sender,
  }: {
    workspaceId: string;
    threadId: string;
    sender: InboxSender;
  }): Promise<InboxAuthorizedConversation> {
    const authContext = await this.userAuthContextService.resolve({
      workspaceId,
      ...sender,
    });
    const memberAuthContext = isDefined(sender.applicationId)
      ? await this.userAuthContextService.resolve({
          workspaceId,
          userWorkspaceId: sender.userWorkspaceId,
          applicationId: null,
        })
      : authContext;
    const thread = await withWorkspaceAuthContext(memberAuthContext, () =>
      this.threadService.getWritableThread({
        workspaceId,
        threadId,
        workspaceMemberId: authContext.workspaceMemberId,
      }),
    );
    if (isDefined(thread.deletedAt)) {
      throw new AiException(
        'Thread is deleted',
        AiExceptionCode.THREAD_NOT_FOUND,
      );
    }
    if (
      !(await this.settingPermissionsService.hasPermissionFlag({
        authContext,
        permissionFlag: PermissionFlagType.AI,
      }))
    ) {
      throw new AiException(
        'Chat execution is not permitted',
        AiExceptionCode.THREAD_NOT_FOUND,
      );
    }
    if (!(await this.hasRole(authContext))) {
      throw new AiException(
        'Chat execution is not permitted',
        AiExceptionCode.THREAD_NOT_FOUND,
      );
    }
    return { authContext, thread };
  }

  // a member with no role left cannot act in the chat nor run the calls they approve
  async hasRole(authContext: WorkspaceAuthContext): Promise<boolean> {
    return isNonEmptyArray(
      await this.rolePermissionsService.findRoleIds({ authContext }),
    );
  }

  // resolved from the application context of the turn that made the call
  async authorizeToolCallResolution({
    workspaceId,
    threadId,
    messageId,
  }: {
    workspaceId: string;
    threadId: string;
    messageId: string;
  }): Promise<string | null> {
    const turnId = await this.findToolCallTurnId({
      workspaceId,
      threadId,
      messageId,
    });
    if (!isDefined(turnId)) {
      throw new AiException(
        'Tool call turn not found',
        AiExceptionCode.MESSAGE_NOT_FOUND,
      );
    }
    const turnPromptMessage = await this.messages.findOne(workspaceId, {
      where: {
        threadId,
        turnId,
        role: InboxMessageRole.USER,
      },
      select: ['senderApplicationId'],
      order: { createdAt: 'ASC', id: 'ASC' },
    });
    const turnStarter =
      turnPromptMessage ??
      (await this.findTurnStarter({
        workspaceId,
        threadId,
        turnId,
      }));
    const request = workspaceAuthContextStorage.getStore();
    if (
      !isDefined(request) ||
      !isUserAuthContext(request) ||
      request.workspace.id !== workspaceId
    ) {
      throw new AiException(
        'Resolving this tool call requires the original application context',
        AiExceptionCode.TOOL_CALL_RESOLUTION_FORBIDDEN,
      );
    }
    const turnApplicationId = turnStarter?.senderApplicationId ?? null;
    const principal = classifyWorkspaceAuthContext(request);
    // an OAuth-only client keeps the person's reach, so it may answer what the person can in Twenty
    const isSignedInPersonAnsweringTwentyTurn =
      !isDefined(turnApplicationId) &&
      principal?.kind === 'oauthClient' &&
      principal.variant === 'withUser';
    if (
      (request.application?.id ?? null) !== turnApplicationId &&
      !isSignedInPersonAnsweringTwentyTurn &&
      principal?.kind !== 'userSession'
    ) {
      throw new AiException(
        'Resolving this tool call requires the original application context',
        AiExceptionCode.TOOL_CALL_RESOLUTION_FORBIDDEN,
      );
    }
    return turnApplicationId;
  }

  async authorizeRetry(args: {
    workspaceId: string;
    threadId: string;
    turnId: string;
    userWorkspaceId: string;
  }) {
    const execution = await this.authorizeJob(args);
    const request = workspaceAuthContextStorage.getStore();
    if (
      isDefined(request) &&
      isUserAuthContext(request) &&
      (request.workspace.id !== args.workspaceId ||
        request.userWorkspaceId !== execution.sender.userWorkspaceId ||
        ((request.application?.id ?? null) !== execution.sender.applicationId &&
          classifyWorkspaceAuthContext(request)?.kind !== 'userSession'))
    ) {
      throw new AiException(
        'Retry requires the original sender context',
        AiExceptionCode.MESSAGE_NOT_FOUND,
      );
    }
    return execution;
  }

  async authorizeJob({
    workspaceId,
    threadId,
    messageId,
    turnId,
    userWorkspaceId,
  }: {
    workspaceId: string;
    threadId: string;
    messageId?: string;
    turnId?: string;
    userWorkspaceId: string;
  }) {
    const { message, sender } = await this.resolveMessage({
      workspaceId,
      threadId,
      messageId,
      turnId,
    });
    if (
      sender.userWorkspaceId !== userWorkspaceId ||
      (isDefined(message) && message.status !== InboxMessageStatus.SENT)
    ) {
      throw new AiException(
        'Message sender does not match execution',
        AiExceptionCode.MESSAGE_NOT_FOUND,
      );
    }
    const authorizedConversation = await this.resolveAuthorizedConversation({
      workspaceId,
      threadId,
      sender,
    });
    return { message, sender, authorizedConversation };
  }
}
