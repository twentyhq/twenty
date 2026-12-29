import {
  UseFilters,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';
import { Args, Int, Mutation } from '@nestjs/graphql';

import { isUndefined } from '@sniptt/guards';
import {
  PermissionFlagType,
  QUERY_MAX_RECORDS,
} from 'twenty-shared/constants';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { ResolverValidationPipe } from 'src/engine/core-modules/graphql/pipes/resolver-validation.pipe';
import { InboxThreadRecordInputDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-thread-record.input';
import { InboxThreadTargetService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-target.service';
import { InboxThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread.service';
import { AgentInboxAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-inbox-access.service';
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
      userSession: {
        standard: true,
        impersonated: true,
        playground: true,
        workspaceAgnostic: false,
      },
      apiKey: false,
      oauthClient: { withUser: true, withoutUser: false },
      application: true,
    },
    requiredPermissionFlags: [PermissionFlagType.AI],
  }),
)
@UseInterceptors(AiGraphqlApiExceptionInterceptor)
@UseFilters(AuthGraphqlApiExceptionFilter)
@UsePipes(ResolverValidationPipe)
@MetadataResolver()
export class AgentInboxThreadResolver {
  constructor(
    private readonly inboxAccessService: AgentInboxAccessService,
    private readonly threadTargetService: InboxThreadTargetService,
    private readonly threadService: InboxThreadService,
  ) {}

  @Mutation(() => Boolean)
  async assignAgentChatThread(
    @Args('threadId', { type: () => UUIDScalarType }) threadId: string,
    @Args('assigneeWorkspaceMemberId', {
      type: () => UUIDScalarType,
      nullable: true,
    })
    assigneeWorkspaceMemberId: string | null | undefined,
  ): Promise<boolean> {
    if (isUndefined(assigneeWorkspaceMemberId)) {
      throw this.buildMissingAssigneeException();
    }

    await this.threadService.assign({
      authContext: getAgentInboxCallerAuthContextOrThrow(),
      threadId,
      assigneeWorkspaceMemberId,
    });

    return true;
  }

  @Mutation(() => Int, {
    description: `Assigns up to ${QUERY_MAX_RECORDS} threads and returns the number skipped.`,
  })
  async assignAgentChatThreads(
    @Args('threadIds', { type: () => [UUIDScalarType] }) threadIds: string[],
    @Args('assigneeWorkspaceMemberId', {
      type: () => UUIDScalarType,
      nullable: true,
    })
    assigneeWorkspaceMemberId: string | null | undefined,
  ): Promise<number> {
    if (isUndefined(assigneeWorkspaceMemberId)) {
      throw this.buildMissingAssigneeException();
    }

    return this.threadService.assignBatch({
      authContext: getAgentInboxCallerAuthContextOrThrow(),
      threadIds,
      assigneeWorkspaceMemberId,
    });
  }

  @Mutation(() => Boolean)
  async attachRecordToInboxThread(
    @Args('input') input: InboxThreadRecordInputDTO,
  ): Promise<boolean> {
    await this.threadTargetService.attachThreadToRecord(
      await this.authorizeThreadRecordLink(input),
    );

    return true;
  }

  @Mutation(() => Boolean)
  async detachRecordFromInboxThread(
    @Args('input') input: InboxThreadRecordInputDTO,
  ): Promise<boolean> {
    await this.threadTargetService.detachThreadFromRecord(
      await this.authorizeThreadRecordLink(input),
    );

    return true;
  }

  private buildMissingAssigneeException() {
    return new AiException(
      'Assignee must be a workspace member id, or null to unassign',
      AiExceptionCode.INVALID_CHAT_THREAD_ASSIGNEE,
    );
  }

  private async authorizeThreadRecordLink(input: InboxThreadRecordInputDTO) {
    const authContext = getAgentInboxCallerAuthContextOrThrow();

    await this.inboxAccessService.assertThreadIsWritableOrThrow({
      authContext,
      threadId: input.threadId,
    });

    return { ...input, workspaceId: authContext.workspace.id, authContext };
  }
}
