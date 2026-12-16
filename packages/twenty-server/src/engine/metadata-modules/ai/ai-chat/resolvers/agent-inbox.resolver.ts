import {
  UseFilters,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';
import { Args, Mutation } from '@nestjs/graphql';

import { isUndefined } from '@sniptt/guards';
import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { ResolverValidationPipe } from 'src/engine/core-modules/graphql/pipes/resolver-validation.pipe';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';
import { AuthApplication } from 'src/engine/decorators/auth/auth-application.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { ArchiveInboxThreadInputDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/archive-inbox-thread.input';
import { AssignInboxThreadInputDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/assign-inbox-thread.input';
import { SendInboxMessageResultDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/send-inbox-message-result.dto';
import { SendInboxMessageInputDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/send-inbox-message.input';
import { InboxAction } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-action.enum';
import { InboxChannelAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-channel-access.service';
import { InboxThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread.service';
import { InboxThreadTriageService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-triage.service';
import { AgentInboxAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-inbox-access.service';
import { AgentInboxProposalService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-inbox-proposal.service';
import { AgentInboxService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-inbox.service';
import { getAgentInboxCallerAuthContextOrThrow } from 'src/engine/metadata-modules/ai/ai-chat/utils/get-agent-inbox-caller-auth-context-or-throw.util';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { AiGraphqlApiExceptionInterceptor } from 'src/engine/metadata-modules/ai/interceptors/ai-graphql-api-exception.interceptor';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';

@UseGuards(
  AccessPolicyGuard({
    authPrincipals: {
      userSession: false,
      apiKey: false,
      oauthClient: false,
      application: true,
    },
    requiredPermissionFlags: [PermissionFlagType.AI],
  }),
)
@UseInterceptors(AiGraphqlApiExceptionInterceptor)
@UseFilters(AuthGraphqlApiExceptionFilter)
@UsePipes(ResolverValidationPipe)
@MetadataResolver()
export class AgentInboxResolver {
  constructor(
    private readonly agentInboxService: AgentInboxService,
    private readonly agentInboxProposalService: AgentInboxProposalService,
    private readonly inboxAccessService: AgentInboxAccessService,
    private readonly triageService: InboxThreadTriageService,
    private readonly channelAccessService: InboxChannelAccessService,
    private readonly threadService: InboxThreadService,
  ) {}

  @Mutation(() => SendInboxMessageResultDTO)
  async sendInboxMessage(
    @Args('input') input: SendInboxMessageInputDTO,
    @AuthWorkspace() workspace: FlatWorkspace,
    @AuthApplication() application: FlatApplication,
  ): Promise<SendInboxMessageResultDTO> {
    const authContext = getAgentInboxCallerAuthContextOrThrow();
    // Checked before anything is written, so a channel the application cannot reach fails the send
    const channel = isDefined(input.inboxChannelUniversalIdentifier)
      ? await this.channelAccessService.findCallerChannelByUniversalIdentifierOrThrow(
          {
            authContext,
            universalIdentifier: input.inboxChannelUniversalIdentifier,
          },
        )
      : undefined;

    return this.agentInboxService.sendMessage({
      workspaceId: workspace.id,
      sender: { type: 'application', application },
      assignerWorkspaceMemberId: isUserAuthContext(authContext)
        ? authContext.workspaceMemberId
        : undefined,
      input,
      fileThreadInChannel: isDefined(channel)
        ? (threadId) =>
            this.threadService.fileThreadInChannel({
              workspaceId: workspace.id,
              threadId,
              channelId: channel.id,
            })
        : undefined,
      resolveProposal: (proposeToolCallInput) =>
        this.agentInboxProposalService.resolveApplicationProposal({
          workspaceId: workspace.id,
          application,
          input: proposeToolCallInput,
        }),
    });
  }

  @Mutation(() => Boolean)
  async archiveInboxThread(
    @Args('input') input: ArchiveInboxThreadInputDTO,
  ): Promise<boolean> {
    const authContext = getAgentInboxCallerAuthContextOrThrow();

    // Without members, the conversation is marked done in its channel
    if (!isDefined(input.workspaceMemberIds)) {
      await this.triageService.applyToChannelCopies({
        threadIds: [input.threadId],
        action: InboxAction.ARCHIVE,
        authContext,
        isCallerInboxKept: true,
      });

      return true;
    }

    await this.inboxAccessService.assertThreadIsWritableOrThrow({
      authContext,
      threadId: input.threadId,
    });

    await this.triageService.archiveForMembers({
      workspaceId: authContext.workspace.id,
      threadId: input.threadId,
      workspaceMemberIds: input.workspaceMemberIds,
    });

    return true;
  }

  @Mutation(() => Boolean)
  async assignInboxThread(
    @Args('input') input: AssignInboxThreadInputDTO,
  ): Promise<boolean> {
    // GraphQL cannot require a nullable field, and a missing assignee must not unassign
    if (isUndefined(input.assigneeWorkspaceMemberId)) {
      throw new AiException(
        'Assignee must be a workspace member id, or null to unassign',
        AiExceptionCode.INVALID_CHAT_THREAD_ASSIGNEE,
      );
    }

    await this.threadService.assign({
      authContext: getAgentInboxCallerAuthContextOrThrow(),
      threadId: input.threadId,
      assigneeWorkspaceMemberId: input.assigneeWorkspaceMemberId,
    });

    return true;
  }
}
