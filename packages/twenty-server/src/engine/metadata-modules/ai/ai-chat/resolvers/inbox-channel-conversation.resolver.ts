import { UseFilters, UseGuards, UseInterceptors } from '@nestjs/common';
import { Args, Mutation, Query } from '@nestjs/graphql';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { INBOX_CHANNEL_ACCESS_POLICY } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-channel-access-policy.constant';
import { InboxChannelConversationIdsArgs } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-channel-conversation-ids.args';
import { InboxChannelThreadIdsDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-channel-thread-ids.dto';
import { MoveInboxConversationToChannelArgs } from 'src/engine/metadata-modules/ai/ai-chat/dtos/move-inbox-conversation-to-channel.args';
import { UpdateInboxConversationChannelStateArgs } from 'src/engine/metadata-modules/ai/ai-chat/dtos/update-inbox-conversation-channel-state.args';
import { InboxAction } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-action.enum';
import { LegacyInboxChannelConversationIdsArgs } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-inbox-channel-conversation-ids.args';
import { LegacyInboxChannelThreadIdsDTO } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-inbox-channel-thread-ids.dto';
import { LegacySnoozeInboxConversationInChannelArgs } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-snooze-inbox-conversation-in-channel.args';
import { LegacyUpdateInboxConversationChannelStateArgs } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-update-inbox-conversation-channel-state.args';
import { InboxChannelThreadsService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-channel-threads.service';
import { InboxThreadTriageService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-triage.service';
import { InboxThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread.service';
import { getAgentInboxCallerAuthContextOrThrow } from 'src/engine/metadata-modules/ai/ai-chat/utils/get-agent-inbox-caller-auth-context-or-throw.util';
import { AiGraphqlApiExceptionInterceptor } from 'src/engine/metadata-modules/ai/interceptors/ai-graphql-api-exception.interceptor';
import { WorkspaceMigrationGraphqlApiExceptionInterceptor } from 'src/engine/workspace-manager/workspace-migration/interceptors/workspace-migration-graphql-api-exception.interceptor';

@UseInterceptors(
  WorkspaceMigrationGraphqlApiExceptionInterceptor,
  AiGraphqlApiExceptionInterceptor,
)
@UseFilters(AuthGraphqlApiExceptionFilter)
@UseGuards(AccessPolicyGuard(INBOX_CHANNEL_ACCESS_POLICY))
@MetadataResolver()
export class InboxChannelConversationResolver {
  constructor(
    private readonly threadService: InboxThreadService,
    private readonly triageService: InboxThreadTriageService,
    private readonly channelThreadsService: InboxChannelThreadsService,
  ) {}

  @Query(() => InboxChannelThreadIdsDTO)
  inboxChannelConversationIds(
    @Args() input: InboxChannelConversationIdsArgs,
  ): Promise<InboxChannelThreadIdsDTO> {
    return this.channelThreadsService.findThreadIds({
      ...input,
      authContext: getAgentInboxCallerAuthContextOrThrow(),
    });
  }

  @Query(() => LegacyInboxChannelThreadIdsDTO, {
    deprecationReason: 'Use inboxChannelConversationIds instead.',
  })
  agentChatChannelThreadIds(
    @Args() input: LegacyInboxChannelConversationIdsArgs,
  ): Promise<LegacyInboxChannelThreadIdsDTO> {
    return this.inboxChannelConversationIds(input);
  }

  @Mutation(() => Boolean)
  async moveInboxConversationToChannel(
    @Args() { threadId, channelId }: MoveInboxConversationToChannelArgs,
  ): Promise<boolean> {
    await this.threadService.moveToChannel({
      threadId,
      channelId: channelId ?? null,
      authContext: getAgentInboxCallerAuthContextOrThrow(),
    });

    return true;
  }

  @Mutation(() => Boolean, {
    deprecationReason: 'Use moveInboxConversationToChannel instead.',
  })
  moveAgentChatThreadToChannel(
    @Args() input: MoveInboxConversationToChannelArgs,
  ): Promise<boolean> {
    return this.moveInboxConversationToChannel(input);
  }

  @Mutation(() => Boolean)
  async updateInboxConversationChannelState(
    @Args() {
      threadIds,
      action,
      snoozedUntil,
    }: UpdateInboxConversationChannelStateArgs,
  ): Promise<boolean> {
    await this.triageService.applyToChannelCopies({
      threadIds,
      action,
      snoozedUntil,
      authContext: getAgentInboxCallerAuthContextOrThrow(),
    });

    return true;
  }

  @Mutation(() => Boolean, {
    deprecationReason: 'Use updateInboxConversationChannelState instead.',
  })
  updateAgentChatThreadChannelInboxState(
    @Args() input: LegacyUpdateInboxConversationChannelStateArgs,
  ): Promise<boolean> {
    return this.updateInboxConversationChannelState(input);
  }

  @Mutation(() => Boolean, {
    deprecationReason: 'Use updateInboxConversationChannelState instead.',
  })
  markAgentChatThreadAsDoneInChannel(
    @Args('threadId', { type: () => UUIDScalarType }) threadId: string,
  ): Promise<boolean> {
    return this.updateInboxConversationChannelState({
      threadIds: [threadId],
      action: InboxAction.ARCHIVE,
    });
  }

  @Mutation(() => Boolean, {
    deprecationReason: 'Use updateInboxConversationChannelState instead.',
  })
  snoozeAgentChatThreadInChannel(
    @Args() {
      threadId,
      snoozedUntil,
    }: LegacySnoozeInboxConversationInChannelArgs,
  ): Promise<boolean> {
    return this.updateInboxConversationChannelState({
      threadIds: [threadId],
      action: InboxAction.SNOOZE,
      snoozedUntil,
    });
  }

  @Mutation(() => Boolean, {
    deprecationReason: 'Use updateInboxConversationChannelState instead.',
  })
  reopenAgentChatThreadInChannel(
    @Args('threadId', { type: () => UUIDScalarType }) threadId: string,
  ): Promise<boolean> {
    return this.updateInboxConversationChannelState({
      threadIds: [threadId],
      action: InboxAction.MOVE_TO_INBOX,
    });
  }
}
