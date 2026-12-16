import { UseFilters, UseGuards, UseInterceptors } from '@nestjs/common';
import { Args, Mutation, Query } from '@nestjs/graphql';

import { PermissionFlagType } from 'twenty-shared/constants';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { INBOX_CHANNEL_ACCESS_POLICY } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-channel-access-policy.constant';
import { INBOX_CHANNEL_SETTINGS_ACCESS_POLICY } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-channel-settings-access-policy.constant';
import { CreateInboxChannelInput } from 'src/engine/metadata-modules/ai/ai-chat/dtos/create-inbox-channel.input';
import { InboxChannelRoleDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-channel-role.dto';
import { InboxChannelSummaryDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-channel-summary.dto';
import { InboxChannelDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-channel.dto';
import { UpdateInboxChannelInput } from 'src/engine/metadata-modules/ai/ai-chat/dtos/update-inbox-channel.input';
import { LegacyCreateInboxChannelInput } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-create-inbox-channel.input';
import { LegacyInboxChannelRoleDTO } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-inbox-channel-role.dto';
import { LegacyInboxChannelSummaryDTO } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-inbox-channel-summary.dto';
import { LegacyInboxChannelDTO } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-inbox-channel.dto';
import { LegacyUpdateInboxChannelInput } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-update-inbox-channel.input';
import { InboxChannelThreadsService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-channel-threads.service';
import { InboxChannelService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-channel.service';
import { getAgentInboxCallerAuthContextOrThrow } from 'src/engine/metadata-modules/ai/ai-chat/utils/get-agent-inbox-caller-auth-context-or-throw.util';
import { AiGraphqlApiExceptionInterceptor } from 'src/engine/metadata-modules/ai/interceptors/ai-graphql-api-exception.interceptor';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { WorkspaceMigrationGraphqlApiExceptionInterceptor } from 'src/engine/workspace-manager/workspace-migration/interceptors/workspace-migration-graphql-api-exception.interceptor';

@UseInterceptors(
  WorkspaceMigrationGraphqlApiExceptionInterceptor,
  AiGraphqlApiExceptionInterceptor,
)
@UseFilters(AuthGraphqlApiExceptionFilter)
@MetadataResolver()
export class InboxChannelResolver {
  constructor(
    private readonly channelService: InboxChannelService,
    private readonly channelThreadsService: InboxChannelThreadsService,
    private readonly settingPermissionsService: SettingPermissionsService,
  ) {}

  @Query(() => [InboxChannelSummaryDTO])
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_ACCESS_POLICY))
  async inboxChannelSummaries(): Promise<InboxChannelSummaryDTO[]> {
    return this.channelThreadsService.findSummaries({
      authContext: getAgentInboxCallerAuthContextOrThrow(),
    });
  }

  @Query(() => [LegacyInboxChannelSummaryDTO], {
    deprecationReason: 'Use inboxChannelSummaries instead.',
  })
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_ACCESS_POLICY))
  agentChatChannelSummaries(): Promise<LegacyInboxChannelSummaryDTO[]> {
    return this.inboxChannelSummaries();
  }

  @Query(() => [InboxChannelDTO])
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_ACCESS_POLICY))
  async inboxChannels(): Promise<InboxChannelDTO[]> {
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

  @Query(() => [LegacyInboxChannelDTO], {
    deprecationReason: 'Use inboxChannels instead.',
  })
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_ACCESS_POLICY))
  agentChatChannels(): Promise<LegacyInboxChannelDTO[]> {
    return this.inboxChannels();
  }

  @Query(() => [InboxChannelRoleDTO])
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_SETTINGS_ACCESS_POLICY))
  async inboxChannelRoles(
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<InboxChannelRoleDTO[]> {
    return this.channelService.findAssignableRoles(workspaceId);
  }

  @Query(() => [LegacyInboxChannelRoleDTO], {
    deprecationReason: 'Use inboxChannelRoles instead.',
  })
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_SETTINGS_ACCESS_POLICY))
  agentChatChannelRoles(
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<LegacyInboxChannelRoleDTO[]> {
    return this.inboxChannelRoles(workspace);
  }

  @Mutation(() => InboxChannelDTO)
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_SETTINGS_ACCESS_POLICY))
  createInboxChannel(
    @Args('input', { type: () => CreateInboxChannelInput })
    input: CreateInboxChannelInput,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<InboxChannelDTO> {
    return this.createChannel({ input, workspaceId });
  }

  @Mutation(() => LegacyInboxChannelDTO, {
    deprecationReason: 'Use createInboxChannel instead.',
  })
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_SETTINGS_ACCESS_POLICY))
  createAgentChatChannel(
    @Args('input', { type: () => LegacyCreateInboxChannelInput })
    input: LegacyCreateInboxChannelInput,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<LegacyInboxChannelDTO> {
    return this.createChannel({ input, workspaceId });
  }

  private createChannel({
    input,
    workspaceId,
  }: {
    input: CreateInboxChannelInput;
    workspaceId: string;
  }): Promise<InboxChannelDTO> {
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
  updateInboxChannel(
    @Args('channelId', { type: () => UUIDScalarType }) channelId: string,
    @Args('input', { type: () => UpdateInboxChannelInput })
    input: UpdateInboxChannelInput,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<InboxChannelDTO> {
    return this.updateChannel({ channelId, input, workspaceId });
  }

  @Mutation(() => LegacyInboxChannelDTO, {
    deprecationReason: 'Use updateInboxChannel instead.',
  })
  @UseGuards(AccessPolicyGuard(INBOX_CHANNEL_SETTINGS_ACCESS_POLICY))
  updateAgentChatChannel(
    @Args('channelId', { type: () => UUIDScalarType }) channelId: string,
    @Args('input', { type: () => LegacyUpdateInboxChannelInput })
    input: LegacyUpdateInboxChannelInput,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<LegacyInboxChannelDTO> {
    return this.updateChannel({ channelId, input, workspaceId });
  }

  private updateChannel({
    channelId,
    input,
    workspaceId,
  }: {
    channelId: string;
    input: UpdateInboxChannelInput;
    workspaceId: string;
  }): Promise<InboxChannelDTO> {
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
  deleteInboxChannel(
    @Args('channelId', { type: () => UUIDScalarType }) channelId: string,
    @Args('destinationChannelId', {
      type: () => UUIDScalarType,
      nullable: true,
    })
    destinationChannelId: string | null,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<boolean> {
    return this.deleteChannel({ channelId, destinationChannelId, workspaceId });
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
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<boolean> {
    return this.deleteChannel({ channelId, destinationChannelId, workspaceId });
  }

  private async deleteChannel({
    channelId,
    destinationChannelId,
    workspaceId,
  }: {
    channelId: string;
    destinationChannelId: string | null;
    workspaceId: string;
  }): Promise<boolean> {
    await this.channelService.deleteChannel({
      channelId,
      destinationChannelId: destinationChannelId ?? null,
      callerAuthContext: getAgentInboxCallerAuthContextOrThrow(),
      workspaceId,
    });

    return true;
  }
}
