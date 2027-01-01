import { UseFilters, UseGuards, UseInterceptors } from '@nestjs/common';
import {
  Args,
  Int,
  Mutation,
  Parent,
  Query,
  ResolveField,
} from '@nestjs/graphql';

import { PermissionFlagType } from 'twenty-shared/constants';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { INBOX_CHANNEL_ACCESS_POLICY } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-channel-access-policy.constant';
import { INBOX_CHANNEL_SETTINGS_ACCESS_POLICY } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-channel-settings-access-policy.constant';
import { InboxChannelDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-channel.dto';
import { InboxChannelRoleDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-channel-role.dto';
import { InboxChannelSharingDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-channel-sharing.dto';
import { InboxChannelSummaryDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-channel-summary.dto';
import { InboxChannelThreadIdsDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-channel-thread-ids.dto';
import { InboxChannelAssignmentFilter } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-channel-assignment-filter.enum';
import { InboxChannelThreadFilter } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-channel-thread-filter.enum';
import { InboxChannelThreadStatus } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-channel-thread-status.enum';
import { InboxAction } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-action.enum';
import { CreateInboxChannelInput } from 'src/engine/metadata-modules/ai/ai-chat/dtos/create-inbox-channel.input';
import { UpdateInboxChannelInput } from 'src/engine/metadata-modules/ai/ai-chat/dtos/update-inbox-channel.input';
import { InboxChannelSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-channel-sharing.service';
import { InboxChannelService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-channel.service';
import { InboxChannelThreadsService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-channel-threads.service';
import { InboxThreadTriageService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-triage.service';
import { InboxThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread.service';
import { getAgentInboxCallerAuthContextOrThrow } from 'src/engine/metadata-modules/ai/ai-chat/utils/get-agent-inbox-caller-auth-context-or-throw.util';
import { RecordSharePrincipalInput } from 'src/engine/permissions/record-share/dtos/record-sharing.dto';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { IS_CUSTOM_DEPRECATION_REASON } from 'src/engine/metadata-modules/utils/constants/is-custom-deprecation-reason.constant';
import { AiGraphqlApiExceptionInterceptor } from 'src/engine/metadata-modules/ai/interceptors/ai-graphql-api-exception.interceptor';
import { WorkspaceMigrationGraphqlApiExceptionInterceptor } from 'src/engine/workspace-manager/workspace-migration/interceptors/workspace-migration-graphql-api-exception.interceptor';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';

@UseInterceptors(
  WorkspaceMigrationGraphqlApiExceptionInterceptor,
  AiGraphqlApiExceptionInterceptor,
)
@UseFilters(AuthGraphqlApiExceptionFilter)
@MetadataResolver(() => InboxChannelDTO)
export class InboxChannelResolver {
  constructor(
    private readonly channelService: InboxChannelService,
    private readonly channelSharingService: InboxChannelSharingService,
    private readonly threadService: InboxThreadService,
    private readonly triageService: InboxThreadTriageService,
    private readonly channelThreadsService: InboxChannelThreadsService,
    private readonly settingPermissionsService: SettingPermissionsService,
  ) {}

  @ResolveField(() => Boolean, {
    deprecationReason: IS_CUSTOM_DEPRECATION_REASON,
  })
  @UseGuards(NoPermissionGuard)
  isCustom(
    @Parent() channel: InboxChannelDTO,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): boolean {
    return channel.applicationId === workspace.workspaceCustomApplicationId;
  }

  @Query(() => InboxChannelThreadIdsDTO)
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_ACCESS_POLICY))
  async agentChatChannelThreadIds(
    @Args('channelId', { type: () => UUIDScalarType }) channelId: string,
    @Args('status', {
      type: () => InboxChannelThreadStatus,
      nullable: true,
    })
    status: InboxChannelThreadStatus | null,
    @Args('assignment', {
      type: () => InboxChannelAssignmentFilter,
      nullable: true,
    })
    assignment: InboxChannelAssignmentFilter | null,
    @Args('filter', {
      type: () => InboxChannelThreadFilter,
      nullable: true,
    })
    filter: InboxChannelThreadFilter | null,
    @Args('first', { type: () => Int, nullable: true }) first: number | null,
    @Args('after', { type: () => String, nullable: true }) after: string | null,
  ): Promise<InboxChannelThreadIdsDTO> {
    return this.channelThreadsService.findThreadIds({
      channelId,
      status,
      assignment,
      filter,
      first,
      after,
      authContext: getAgentInboxCallerAuthContextOrThrow(),
    });
  }

  @Query(() => [InboxChannelSummaryDTO])
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_ACCESS_POLICY))
  async agentChatChannelSummaries(): Promise<InboxChannelSummaryDTO[]> {
    return this.channelThreadsService.findSummaries({
      authContext: getAgentInboxCallerAuthContextOrThrow(),
    });
  }

  @Query(() => [InboxChannelDTO])
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_ACCESS_POLICY))
  async agentChatChannels(): Promise<InboxChannelDTO[]> {
    const authContext = getAgentInboxCallerAuthContextOrThrow();

    return this.channelService.findChannels({
      authContext,
      canManageChannels: await this.settingPermissionsService.hasPermissionFlag(
        {
          authContext,
          permissionFlag: PermissionFlagType.AI_SETTINGS,
        },
      ),
    });
  }

  @Query(() => InboxChannelSharingDTO)
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_SETTINGS_ACCESS_POLICY))
  async agentChatChannelSharing(
    @Args('channelId', { type: () => UUIDScalarType }) channelId: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<InboxChannelSharingDTO> {
    return this.channelSharingService.findSharing({ workspace, channelId });
  }

  @Mutation(() => InboxChannelSharingDTO)
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_SETTINGS_ACCESS_POLICY))
  async setAgentChatChannelShare(
    @Args('channelId', { type: () => UUIDScalarType }) channelId: string,
    @Args('principal') principal: RecordSharePrincipalInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<InboxChannelSharingDTO> {
    return this.channelSharingService.setShare({
      workspace,
      channelId,
      principal,
    });
  }

  @Mutation(() => InboxChannelSharingDTO)
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_SETTINGS_ACCESS_POLICY))
  async removeAgentChatChannelShare(
    @Args('channelId', { type: () => UUIDScalarType }) channelId: string,
    @Args('principal') principal: RecordSharePrincipalInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<InboxChannelSharingDTO> {
    return this.channelSharingService.removeShare({
      workspace,
      channelId,
      principal,
    });
  }

  @Query(() => [InboxChannelRoleDTO], {
    deprecationReason: 'Use agentChatChannelSharing instead',
  })
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_SETTINGS_ACCESS_POLICY))
  async agentChatChannelRoles(
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<InboxChannelRoleDTO[]> {
    return this.channelService.findAssignableRoles(workspaceId);
  }

  @Mutation(() => InboxChannelDTO)
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_SETTINGS_ACCESS_POLICY))
  async createAgentChatChannel(
    @Args('input', { type: () => CreateInboxChannelInput })
    input: CreateInboxChannelInput,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<InboxChannelDTO> {
    return this.channelService.createChannel({
      name: input.name,
      icon: input.icon ?? null,
      color: input.color ?? null,
      roleIds: input.roleIds,
      workspaceId,
    });
  }

  @Mutation(() => InboxChannelDTO)
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_SETTINGS_ACCESS_POLICY))
  async updateAgentChatChannel(
    @Args('channelId', { type: () => UUIDScalarType }) channelId: string,
    @Args('input', { type: () => UpdateInboxChannelInput })
    input: UpdateInboxChannelInput,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<InboxChannelDTO> {
    return this.channelService.updateChannel({
      channelId,
      changes: {
        name: input.name ?? undefined,
        icon: input.icon,
        color: input.color,
        position: input.position ?? undefined,
        roleIds: input.roleIds ?? undefined,
      },
      workspaceId,
    });
  }

  @Mutation(() => Boolean)
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_SETTINGS_ACCESS_POLICY))
  async deleteAgentChatChannel(
    @Args('channelId', { type: () => UUIDScalarType }) channelId: string,
    @Args('destinationChannelId', {
      type: () => UUIDScalarType,
      nullable: true,
    })
    destinationChannelId: string | null,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<boolean> {
    await this.channelService.deleteChannel({
      channelId,
      destinationChannelId: destinationChannelId ?? null,
      callerAuthContext: getAgentInboxCallerAuthContextOrThrow(),
      workspaceId,
    });

    return true;
  }

  @Mutation(() => Boolean)
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_ACCESS_POLICY))
  async moveAgentChatThreadToChannel(
    @Args('threadId', { type: () => UUIDScalarType }) threadId: string,
    @Args('channelId', { type: () => UUIDScalarType, nullable: true })
    channelId: string | null,
  ): Promise<boolean> {
    await this.threadService.moveToChannel({
      threadId,
      channelId: channelId ?? null,
      authContext: getAgentInboxCallerAuthContextOrThrow(),
    });

    return true;
  }

  @Mutation(() => Boolean, {
    deprecationReason: 'Use updateAgentChatThreadChannelInboxState instead',
  })
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_ACCESS_POLICY))
  async markAgentChatThreadAsDoneInChannel(
    @Args('threadId', { type: () => UUIDScalarType }) threadId: string,
  ): Promise<boolean> {
    await this.triageService.applyToChannelCopies({
      threadIds: [threadId],
      action: InboxAction.ARCHIVE,
      authContext: getAgentInboxCallerAuthContextOrThrow(),
    });

    return true;
  }

  @Mutation(() => Boolean, {
    deprecationReason: 'Use updateAgentChatThreadChannelInboxState instead',
  })
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_ACCESS_POLICY))
  async snoozeAgentChatThreadInChannel(
    @Args('threadId', { type: () => UUIDScalarType }) threadId: string,
    @Args('snoozedUntil', { type: () => Date }) snoozedUntil: Date,
  ): Promise<boolean> {
    await this.triageService.applyToChannelCopies({
      threadIds: [threadId],
      action: InboxAction.SNOOZE,
      snoozedUntil,
      authContext: getAgentInboxCallerAuthContextOrThrow(),
    });

    return true;
  }

  @Mutation(() => Boolean, {
    deprecationReason: 'Use updateAgentChatThreadChannelInboxState instead',
  })
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_ACCESS_POLICY))
  async reopenAgentChatThreadInChannel(
    @Args('threadId', { type: () => UUIDScalarType }) threadId: string,
  ): Promise<boolean> {
    await this.triageService.applyToChannelCopies({
      threadIds: [threadId],
      action: InboxAction.MOVE_TO_INBOX,
      authContext: getAgentInboxCallerAuthContextOrThrow(),
    });

    return true;
  }

  @Mutation(() => Boolean)
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_ACCESS_POLICY))
  async updateAgentChatThreadChannelInboxState(
    @Args('threadIds', { type: () => [UUIDScalarType] }) threadIds: string[],
    @Args('action', { type: () => InboxAction })
    action: InboxAction,
    @Args('snoozedUntil', { type: () => Date, nullable: true })
    snoozedUntil: Date | null,
  ): Promise<boolean> {
    await this.triageService.applyToChannelCopies({
      threadIds,
      action,
      snoozedUntil,
      authContext: getAgentInboxCallerAuthContextOrThrow(),
    });

    return true;
  }
}
