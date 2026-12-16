import { UseFilters, UseGuards, UseInterceptors } from '@nestjs/common';
import {
  Args,
  Int,
  Mutation,
  Parent,
  Query,
  ResolveField,
} from '@nestjs/graphql';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';
import { INBOX_CHANNEL_ACCESS_POLICY } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-channel-access-policy.constant';
import { INBOX_CHANNEL_SETTINGS_ACCESS_POLICY } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-channel-settings-access-policy.constant';
import { type InboxAction } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-action.enum';
import { type InboxChannelAssignmentFilter } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-channel-assignment-filter.enum';
import { type InboxChannelThreadFilter } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-channel-thread-filter.enum';
import { type InboxChannelThreadStatus } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-channel-thread-status.enum';
import { LegacyCreateInboxChannelInput } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-create-inbox-channel.input';
import { LEGACY_INBOX_ACTION } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-inbox-action.enum';
import { LEGACY_INBOX_CHANNEL_ASSIGNMENT_FILTER } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-inbox-channel-assignment-filter.enum';
import { LegacyInboxChannelRoleDTO } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-inbox-channel-role.dto';
import { LegacyInboxChannelSummaryDTO } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-inbox-channel-summary.dto';
import { LEGACY_INBOX_CHANNEL_THREAD_FILTER } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-inbox-channel-thread-filter.enum';
import { LegacyInboxChannelThreadIdsDTO } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-inbox-channel-thread-ids.dto';
import { LEGACY_INBOX_CHANNEL_THREAD_STATUS } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-inbox-channel-thread-status.enum';
import { LegacyInboxChannelDTO } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-inbox-channel.dto';
import { LegacyUpdateInboxChannelInput } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-update-inbox-channel.input';
import { InboxChannelResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/inbox-channel.resolver';
import { AiGraphqlApiExceptionInterceptor } from 'src/engine/metadata-modules/ai/interceptors/ai-graphql-api-exception.interceptor';
import { IS_CUSTOM_DEPRECATION_REASON } from 'src/engine/metadata-modules/utils/constants/is-custom-deprecation-reason.constant';
import { WorkspaceMigrationGraphqlApiExceptionInterceptor } from 'src/engine/workspace-manager/workspace-migration/interceptors/workspace-migration-graphql-api-exception.interceptor';

@UseInterceptors(
  WorkspaceMigrationGraphqlApiExceptionInterceptor,
  AiGraphqlApiExceptionInterceptor,
)
@UseFilters(AuthGraphqlApiExceptionFilter)
@MetadataResolver(() => LegacyInboxChannelDTO)
export class LegacyInboxChannelResolver {
  constructor(private readonly inboxChannelResolver: InboxChannelResolver) {}

  @ResolveField(() => Boolean, {
    deprecationReason: IS_CUSTOM_DEPRECATION_REASON,
  })
  @UseGuards(NoPermissionGuard)
  isCustom(
    @Parent() channel: LegacyInboxChannelDTO,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): boolean {
    return this.inboxChannelResolver.isCustom(channel, workspace);
  }

  @Query(() => LegacyInboxChannelThreadIdsDTO, {
    deprecationReason: 'Use inboxChannelConversationIds instead.',
  })
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_ACCESS_POLICY))
  agentChatChannelThreadIds(
    @Args('channelId', { type: () => UUIDScalarType }) channelId: string,
    @Args('status', {
      type: () => LEGACY_INBOX_CHANNEL_THREAD_STATUS,
      nullable: true,
    })
    status: InboxChannelThreadStatus | null,
    @Args('assignment', {
      type: () => LEGACY_INBOX_CHANNEL_ASSIGNMENT_FILTER,
      nullable: true,
    })
    assignment: InboxChannelAssignmentFilter | null,
    @Args('filter', {
      type: () => LEGACY_INBOX_CHANNEL_THREAD_FILTER,
      nullable: true,
    })
    filter: InboxChannelThreadFilter | null,
    @Args('first', { type: () => Int, nullable: true }) first: number | null,
    @Args('after', { type: () => String, nullable: true }) after: string | null,
  ): Promise<LegacyInboxChannelThreadIdsDTO> {
    return this.inboxChannelResolver.inboxChannelConversationIds(
      channelId,
      status,
      assignment,
      filter,
      first,
      after,
    );
  }

  @Query(() => [LegacyInboxChannelSummaryDTO], {
    deprecationReason: 'Use inboxChannelSummaries instead.',
  })
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_ACCESS_POLICY))
  agentChatChannelSummaries(): Promise<LegacyInboxChannelSummaryDTO[]> {
    return this.inboxChannelResolver.inboxChannelSummaries();
  }

  @Query(() => [LegacyInboxChannelDTO], {
    deprecationReason: 'Use inboxChannels instead.',
  })
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_ACCESS_POLICY))
  agentChatChannels(): Promise<LegacyInboxChannelDTO[]> {
    return this.inboxChannelResolver.inboxChannels();
  }

  @Query(() => [LegacyInboxChannelRoleDTO], {
    deprecationReason: 'Use inboxChannelRoles instead.',
  })
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_SETTINGS_ACCESS_POLICY))
  agentChatChannelRoles(
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<LegacyInboxChannelRoleDTO[]> {
    return this.inboxChannelResolver.inboxChannelRoles(workspace);
  }

  @Mutation(() => LegacyInboxChannelDTO, {
    deprecationReason: 'Use createInboxChannel instead.',
  })
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_SETTINGS_ACCESS_POLICY))
  createAgentChatChannel(
    @Args('input', { type: () => LegacyCreateInboxChannelInput })
    input: LegacyCreateInboxChannelInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<LegacyInboxChannelDTO> {
    return this.inboxChannelResolver.createInboxChannel(input, workspace);
  }

  @Mutation(() => LegacyInboxChannelDTO, {
    deprecationReason: 'Use updateInboxChannel instead.',
  })
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_SETTINGS_ACCESS_POLICY))
  updateAgentChatChannel(
    @Args('channelId', { type: () => UUIDScalarType }) channelId: string,
    @Args('input', { type: () => LegacyUpdateInboxChannelInput })
    input: LegacyUpdateInboxChannelInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<LegacyInboxChannelDTO> {
    return this.inboxChannelResolver.updateInboxChannel(
      channelId,
      input,
      workspace,
    );
  }

  @Mutation(() => Boolean, {
    deprecationReason: 'Use deleteInboxChannel instead.',
  })
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_SETTINGS_ACCESS_POLICY))
  deleteAgentChatChannel(
    @Args('channelId', { type: () => UUIDScalarType }) channelId: string,
    @Args('destinationChannelId', {
      type: () => UUIDScalarType,
      nullable: true,
    })
    destinationChannelId: string | null,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<boolean> {
    return this.inboxChannelResolver.deleteInboxChannel(
      channelId,
      destinationChannelId,
      workspace,
    );
  }

  @Mutation(() => Boolean, {
    deprecationReason: 'Use moveInboxConversationToChannel instead.',
  })
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_ACCESS_POLICY))
  moveAgentChatThreadToChannel(
    @Args('threadId', { type: () => UUIDScalarType }) threadId: string,
    @Args('channelId', { type: () => UUIDScalarType, nullable: true })
    channelId: string | null,
  ): Promise<boolean> {
    return this.inboxChannelResolver.moveInboxConversationToChannel(
      threadId,
      channelId,
    );
  }

  @Mutation(() => Boolean, {
    deprecationReason: 'Use updateInboxConversationChannelState instead.',
  })
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_ACCESS_POLICY))
  updateAgentChatThreadChannelInboxState(
    @Args('threadIds', { type: () => [UUIDScalarType] }) threadIds: string[],
    @Args('action', { type: () => LEGACY_INBOX_ACTION })
    action: InboxAction,
    @Args('snoozedUntil', { type: () => Date, nullable: true })
    snoozedUntil: Date | null,
  ): Promise<boolean> {
    return this.inboxChannelResolver.updateInboxConversationChannelState(
      threadIds,
      action,
      snoozedUntil,
    );
  }
}
