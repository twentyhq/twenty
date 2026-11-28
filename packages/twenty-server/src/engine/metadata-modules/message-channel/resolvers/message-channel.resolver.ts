import { UseGuards, UseInterceptors, UseFilters } from '@nestjs/common';
import {
  Args,
  Context,
  Int,
  Mutation,
  Parent,
  Query,
  ResolveField,
} from '@nestjs/graphql';

import DataLoader from 'dataloader';
import { PermissionFlagType } from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { Not } from 'typeorm';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { buildPublicConnectedAccount } from 'src/engine/metadata-modules/connected-account/utils/build-public-connected-account.util';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthApplication } from 'src/engine/decorators/auth/auth-application.decorator';
import { AuthUserWorkspaceId } from 'src/engine/decorators/auth/auth-user-workspace-id.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AllowSuspendedWorkspace } from 'src/engine/decorators/auth/allow-suspended-workspace.decorator';
import { CustomPermissionGuard } from 'src/engine/guards/custom-permission.guard';
import { ConnectedAccountMetadataService } from 'src/engine/metadata-modules/connected-account/connected-account-metadata.service';
import { ConnectedAccountPublicDTO } from 'src/engine/metadata-modules/connected-account/dtos/connected-account-public.dto';
import { CreateEmailGroupChannelInput } from 'src/engine/metadata-modules/message-channel/dtos/create-email-group-channel.input';
import { UpdateEmailGroupChannelInput } from 'src/engine/metadata-modules/message-channel/dtos/update-email-group-channel.input';
import { CreateEmailGroupChannelOutput } from 'src/engine/metadata-modules/message-channel/dtos/create-email-group-channel.output';
import { MessageChannelDTO } from 'src/engine/metadata-modules/message-channel/dtos/message-channel.dto';
import { UpdateMessageChannelInput } from 'src/engine/metadata-modules/message-channel/dtos/update-message-channel.input';
import { MessageChannelGraphqlApiExceptionInterceptor } from 'src/engine/metadata-modules/message-channel/interceptors/message-channel-graphql-api-exception.interceptor';
import { MessageChannelMetadataService } from 'src/engine/metadata-modules/message-channel/message-channel-metadata.service';
import { ApplicationMessageChannelsService } from 'src/engine/metadata-modules/message-channel/services/application-message-channels.service';
import {
  MessageChannelException,
  MessageChannelExceptionCode,
} from 'src/engine/metadata-modules/message-channel/message-channel.exception';
import { MessageFolderEntity } from 'src/engine/metadata-modules/message-folder/entities/message-folder.entity';
import { ApplicationMessageSendService } from 'src/engine/metadata-modules/message-channel/services/application-message-send.service';
import { MessagingProcessGroupEmailActionsService } from 'src/modules/messaging/message-import-manager/services/messaging-process-group-email-actions.service';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import {
  MessageChannelPendingGroupEmailsAction,
  MessageChannelSyncStage,
  MessageChannelType,
  MessageFolderPendingSyncAction,
} from 'twenty-shared/types';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';
import { ROLES_READING_ALL_RECORDS_ACCESS_POLICY } from 'src/engine/permissions/channel-visibility/constants/roles-reading-all-records-access-policy.constant';
import { RolesReadingAllRecordsDTO } from 'src/engine/permissions/channel-visibility/dtos/roles-reading-all-records.dto';
import { ChannelVisibilityRoleWideAccessReadService } from 'src/engine/permissions/channel-visibility/services/channel-visibility-role-wide-access-read.service';

const MESSAGE_CHANNEL_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: {
      standard: true,
      impersonated: true,
      playground: true,
      workspaceAgnostic: false,
    },
    apiKey: true,
    oauthClient: true,
    application: true,
  },
  requiredPermissionFlags: [],
};

const EMAIL_GROUP_CHANNEL_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: {
      standard: true,
      impersonated: true,
      playground: true,
      workspaceAgnostic: false,
    },
    apiKey: true,
    oauthClient: true,
    application: true,
  },
  requiredPermissionFlags: [PermissionFlagType.WORKSPACE],
};

@UseInterceptors(MessageChannelGraphqlApiExceptionInterceptor)
@MetadataResolver(() => MessageChannelDTO)
@UseFilters(AuthGraphqlApiExceptionFilter)
export class MessageChannelResolver {
  private readonly startableChannelLoadersByRequest = new WeakMap<
    object,
    DataLoader<MessageChannelDTO, boolean, string>
  >();

  constructor(
    private readonly messageChannelMetadataService: MessageChannelMetadataService,
    private readonly connectedAccountMetadataService: ConnectedAccountMetadataService,
    private readonly applicationMessageChannelsService: ApplicationMessageChannelsService,
    @InjectWorkspaceScopedRepository(MessageFolderEntity)
    private readonly messageFolderRepository: WorkspaceScopedRepository<MessageFolderEntity>,
    private readonly messagingProcessGroupEmailActionsService: MessagingProcessGroupEmailActionsService,
    private readonly applicationMessageSendService: ApplicationMessageSendService,
    private readonly channelVisibilityRoleWideAccessReadService: ChannelVisibilityRoleWideAccessReadService,
  ) {}

  @ResolveField('importProgress', () => Int, { nullable: true })
  @UseGuards(NoPermissionGuard)
  async importProgress(
    @Parent() messageChannel: MessageChannelDTO,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<number | null> {
    return this.messageChannelMetadataService.getImportProgress({
      messageChannelId: messageChannel.id,
      workspaceId: workspace.id,
    });
  }

  @ResolveField('canStartConversation', () => Boolean)
  @UseGuards(NoPermissionGuard)
  async canStartConversation(
    @Parent() messageChannel: MessageChannelDTO,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Context() context: object,
    @AuthUserWorkspaceId({ allowUndefined: true }) userWorkspaceId?: string,
  ): Promise<boolean> {
    if (!isDefined(userWorkspaceId)) {
      return false;
    }

    return this.findStartableChannelLoader({
      context,
      userWorkspaceId,
      workspaceId: workspace.id,
    }).load(messageChannel);
  }

  private findStartableChannelLoader({
    context,
    userWorkspaceId,
    workspaceId,
  }: {
    context: object;
    userWorkspaceId: string;
    workspaceId: string;
  }): DataLoader<MessageChannelDTO, boolean, string> {
    const existingLoader = this.startableChannelLoadersByRequest.get(context);

    if (isDefined(existingLoader)) {
      return existingLoader;
    }

    const loader = new DataLoader<MessageChannelDTO, boolean, string>(
      async (messageChannels) => {
        const startableMessageChannelIds =
          await this.applicationMessageSendService.findStartableMessageChannelIds(
            {
              messageChannels: [...messageChannels],
              userWorkspaceId,
              workspaceId,
            },
          );

        return messageChannels.map(({ id }) =>
          startableMessageChannelIds.has(id),
        );
      },
      { cacheKeyFn: ({ id }) => id },
    );

    this.startableChannelLoadersByRequest.set(context, loader);

    return loader;
  }

  @ResolveField('connectedAccount', () => ConnectedAccountPublicDTO, {
    nullable: true,
  })
  @UseGuards(NoPermissionGuard)
  async connectedAccount(
    @Parent() messageChannel: MessageChannelDTO,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUserWorkspaceId({ allowUndefined: true }) userWorkspaceId?: string,
    @AuthApplication({ allowUndefined: true }) application?: FlatApplication,
  ): Promise<ConnectedAccountPublicDTO | null> {
    if (messageChannel.type === MessageChannelType.EMAIL_GROUP) {
      const account = await this.connectedAccountMetadataService.findById({
        id: messageChannel.connectedAccountId,
        workspaceId: workspace.id,
      });

      return buildPublicConnectedAccount(account);
    }

    // app connections have no member owner, so reachability is delegated to the app-facing predicate, which also
    // stops one member reaching another's private connection through the app
    if (
      isDefined(application) &&
      messageChannel.type === MessageChannelType.APP
    ) {
      const account =
        await this.applicationMessageChannelsService.findReachableConnectedAccount(
          {
            applicationId: application.id,
            workspaceId: workspace.id,
            requestUserWorkspaceId: userWorkspaceId ?? null,
            connectedAccountId: messageChannel.connectedAccountId,
          },
        );

      return isDefined(account) ? buildPublicConnectedAccount(account) : null;
    }

    if (!isDefined(userWorkspaceId)) {
      return null;
    }

    const account =
      await this.connectedAccountMetadataService.findByIdAndUserWorkspaceId({
        id: messageChannel.connectedAccountId,
        userWorkspaceId,
        workspaceId: workspace.id,
      });

    return buildPublicConnectedAccount(account);
  }

  @Query(() => [MessageChannelDTO])
  @UseGuards(AccessPolicyGuard(MESSAGE_CHANNEL_ACCESS_POLICY))
  @AllowSuspendedWorkspace()
  async myMessageChannels(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUserWorkspaceId() userWorkspaceId: string,
    @Args('connectedAccountId', {
      type: () => UUIDScalarType,
      nullable: true,
    })
    connectedAccountId?: string,
  ): Promise<MessageChannelDTO[]> {
    if (connectedAccountId) {
      return this.messageChannelMetadataService.findByConnectedAccountIdForUser(
        {
          connectedAccountId,
          userWorkspaceId,
          workspaceId: workspace.id,
        },
      );
    }

    return this.messageChannelMetadataService.findByUserWorkspaceId({
      userWorkspaceId,
      workspaceId: workspace.id,
    });
  }

  @Query(() => RolesReadingAllRecordsDTO)
  @UseGuards(AccessPolicyGuard(ROLES_READING_ALL_RECORDS_ACCESS_POLICY))
  async rolesReadingAllMessages(
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<RolesReadingAllRecordsDTO> {
    return this.channelVisibilityRoleWideAccessReadService.findRolesReadingAllRecords(
      {
        workspaceId: workspace.id,
        objectUniversalIdentifier: STANDARD_OBJECTS.message.universalIdentifier,
      },
    );
  }

  @Mutation(() => MessageChannelDTO)
  @UseGuards(
    AccessPolicyGuard(MESSAGE_CHANNEL_ACCESS_POLICY),
    CustomPermissionGuard,
  )
  async updateMessageChannel(
    @Args('input') input: UpdateMessageChannelInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUserWorkspaceId() userWorkspaceId: string,
  ): Promise<MessageChannelDTO> {
    const messageChannel =
      await this.messageChannelMetadataService.verifyAdministrableByCaller({
        id: input.id,
        userWorkspaceId,
        workspaceId: workspace.id,
      });

    // app channel settings belong to the creating app and go through updateAppMessageChannel
    if (messageChannel.type === MessageChannelType.APP) {
      throw new MessageChannelException(
        `Message channel ${input.id} is owned by an application and cannot be updated through this endpoint`,
        MessageChannelExceptionCode.MESSAGE_CHANNEL_OWNERSHIP_VIOLATION,
      );
    }

    const isSyncOngoing =
      messageChannel.syncStage ===
      MessageChannelSyncStage.MESSAGE_LIST_FETCH_ONGOING;

    const foldersWithPendingAction = await this.messageFolderRepository.find(
      workspace.id,
      {
        where: {
          messageChannelId: messageChannel.id,
          pendingSyncAction: Not(MessageFolderPendingSyncAction.NONE),
        },
      },
    );

    const hasPendingGroupEmailsAction =
      messageChannel.pendingGroupEmailsAction !==
      MessageChannelPendingGroupEmailsAction.NONE;

    if (
      isSyncOngoing &&
      (foldersWithPendingAction.length > 0 || hasPendingGroupEmailsAction)
    ) {
      throw new MessageChannelException(
        'Cannot update message channel while sync is ongoing with pending actions',
        MessageChannelExceptionCode.INVALID_MESSAGE_CHANNEL_INPUT,
      );
    }

    if (
      messageChannel.type === MessageChannelType.EMAIL &&
      messageChannel.syncStage !==
        MessageChannelSyncStage.PENDING_CONFIGURATION &&
      isDefined(input.update.excludeGroupEmails) &&
      input.update.excludeGroupEmails !== messageChannel.excludeGroupEmails
    ) {
      await this.messagingProcessGroupEmailActionsService.markMessageChannelAsPendingGroupEmailsAction(
        messageChannel,
        workspace.id,
        input.update.excludeGroupEmails
          ? MessageChannelPendingGroupEmailsAction.GROUP_EMAILS_DELETION
          : MessageChannelPendingGroupEmailsAction.GROUP_EMAILS_IMPORT,
      );
    }

    return this.messageChannelMetadataService.update({
      id: input.id,
      workspaceId: workspace.id,
      data: input.update,
    });
  }

  @Mutation(() => CreateEmailGroupChannelOutput)
  @UseGuards(AccessPolicyGuard(EMAIL_GROUP_CHANNEL_ACCESS_POLICY))
  async createEmailGroupChannel(
    @Args('input') input: CreateEmailGroupChannelInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUserWorkspaceId() userWorkspaceId: string,
  ): Promise<CreateEmailGroupChannelOutput> {
    return this.messageChannelMetadataService.createEmailGroupChannel({
      handle: input.handle,
      displayName: input.displayName,
      userWorkspaceId,
      workspaceId: workspace.id,
    });
  }

  @Mutation(() => MessageChannelDTO)
  @UseGuards(AccessPolicyGuard(EMAIL_GROUP_CHANNEL_ACCESS_POLICY))
  async updateEmailGroupChannel(
    @Args('input') input: UpdateEmailGroupChannelInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUserWorkspaceId() userWorkspaceId: string,
  ): Promise<MessageChannelDTO> {
    return this.messageChannelMetadataService.updateEmailGroupChannel({
      id: input.id,
      displayName: input.displayName,
      userWorkspaceId,
      workspaceId: workspace.id,
    });
  }

  @Mutation(() => MessageChannelDTO)
  @UseGuards(AccessPolicyGuard(EMAIL_GROUP_CHANNEL_ACCESS_POLICY))
  async deleteEmailGroupChannel(
    @Args('id', { type: () => UUIDScalarType }) id: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUserWorkspaceId() userWorkspaceId: string,
  ): Promise<MessageChannelDTO> {
    return this.messageChannelMetadataService.deleteEmailGroupChannel({
      id,
      userWorkspaceId,
      workspaceId: workspace.id,
    });
  }
}
