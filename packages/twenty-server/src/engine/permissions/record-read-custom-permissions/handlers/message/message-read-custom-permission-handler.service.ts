import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED } from 'twenty-shared/constants';
import { type ObjectRecordEvent } from 'twenty-shared/database-events';
import {
  MessageChannelVisibility,
  type ObjectRecord,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { In, Repository } from 'typeorm';

import { RecordReadCustomPermissionHandler } from 'src/engine/permissions/record-read-custom-permissions/decorators/record-read-custom-permission-handler.decorator';
import {
  type RecordReadCustomPermissionEventsInput,
  type RecordReadCustomPermissionHandlerService,
} from 'src/engine/permissions/record-read-custom-permissions/types/record-read-custom-permission-handler-service.type';
import { type ChannelContentViewer } from 'src/engine/permissions/record-read-custom-permissions/types/channel-content-viewer.type';
import { buildChannelContentViewerFromAuthContext } from 'src/engine/permissions/record-read-custom-permissions/utils/build-channel-content-viewer-from-auth-context.util';
import { buildChannelContentViewerFromPrincipals } from 'src/engine/permissions/record-read-custom-permissions/utils/build-channel-content-viewer-from-principals.util';
import { redactRecordEventSnapshots } from 'src/engine/permissions/record-read-custom-permissions/utils/redact-record-event-snapshots.util';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { isChannelVisibilityEnforcedByPrincipalBaseAccessRole } from 'src/engine/permissions/channel-visibility/utils/is-channel-visibility-enforced-by-principal-base-access-role.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { type MessageChannelMessageAssociationWorkspaceEntity } from 'src/modules/messaging/common/standard-objects/message-channel-message-association.workspace-entity';

const RESTRICTED_MESSAGE_FIELD_NAMES = ['subject', 'text', 'attachments'];

@Injectable()
@RecordReadCustomPermissionHandler('message')
export class MessageReadCustomPermissionHandlerService implements RecordReadCustomPermissionHandlerService {
  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    @InjectRepository(MessageChannelEntity)
    private readonly messageChannelRepository: Repository<MessageChannelEntity>,
  ) {}

  public async applyToRecords({
    records,
    authContext,
  }: {
    records: ObjectRecord[];
    authContext: WorkspaceAuthContext;
  }): Promise<void> {
    if (isChannelVisibilityEnforcedByPrincipalBaseAccessRole(authContext)) {
      return;
    }

    await this.redactRecords({
      records,
      viewer: buildChannelContentViewerFromAuthContext(authContext),
    });
  }

  public async applyToEvents<TEvent extends ObjectRecordEvent>({
    events,
    permissionsPrincipals,
  }: RecordReadCustomPermissionEventsInput<TEvent>): Promise<TEvent[]> {
    if (permissionsPrincipals.mainPrincipal.type === 'workspaceMember') {
      return events;
    }

    return redactRecordEventSnapshots({
      events,
      redactRecords: (records) =>
        this.redactRecords({
          records,
          viewer: buildChannelContentViewerFromPrincipals(
            permissionsPrincipals,
          ),
        }),
    });
  }

  private async redactRecords({
    records,
    viewer,
  }: {
    records: ObjectRecord[];
    viewer: ChannelContentViewer;
  }): Promise<void> {
    const restrictableMessages = records.filter((message) =>
      RESTRICTED_MESSAGE_FIELD_NAMES.some((fieldName) => fieldName in message),
    );

    if (restrictableMessages.length === 0) {
      return;
    }

    const { fullyVisibleMessageIds, subjectVisibleMessageIds } =
      await this.findVisibleMessageIds({
        messageIds: restrictableMessages.map((message) => message.id),
        viewer,
      });

    for (const message of restrictableMessages) {
      if (fullyVisibleMessageIds.has(message.id)) {
        continue;
      }

      if ('text' in message) {
        message.text = FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED;
      }

      if ('attachments' in message) {
        message.attachments = [];
      }

      if (!subjectVisibleMessageIds.has(message.id) && 'subject' in message) {
        message.subject = FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED;
      }
    }
  }

  public async findVisibleMessageIds({
    messageIds: requestedMessageIds,
    viewer,
  }: {
    messageIds: string[];
    viewer: ChannelContentViewer;
  }): Promise<{
    fullyVisibleMessageIds: Set<string>;
    subjectVisibleMessageIds: Set<string>;
  }> {
    const { workspaceId } = viewer;
    const fullyVisibleMessageIds = new Set<string>();
    const subjectVisibleMessageIds = new Set<string>();

    const messageIds = [...new Set(requestedMessageIds)].filter(isDefined);

    if (messageIds.length === 0) {
      return { fullyVisibleMessageIds, subjectVisibleMessageIds };
    }

    const messageChannelMessageAssociations =
      await this.workspaceOrmManager.executeInWorkspaceContext(
        async () =>
          this.workspaceOrmManager
            .getRepositoryWithoutPermissionChecks<MessageChannelMessageAssociationWorkspaceEntity>(
              'messageChannelMessageAssociation',
            )
            .find({
              where: { messageId: In(messageIds) },
            }),
        buildSystemAuthContext(workspaceId),
        { lite: true },
      );

    const messageChannelIds = [
      ...new Set(
        messageChannelMessageAssociations.map(
          (association) => association.messageChannelId,
        ),
      ),
    ];

    if (messageChannelIds.length === 0) {
      return { fullyVisibleMessageIds, subjectVisibleMessageIds };
    }

    const messageChannels = await this.messageChannelRepository.find({
      where: { id: In(messageChannelIds), workspaceId },
      select: {
        id: true,
        visibility: true,
        connectedAccount: {
          id: true,
          userWorkspaceId: true,
          applicationId: true,
        },
      },
      relations: { connectedAccount: true },
    });

    const messageChannelById = new Map(
      messageChannels.map((messageChannel) => [
        messageChannel.id,
        messageChannel,
      ]),
    );

    for (const association of messageChannelMessageAssociations) {
      const messageChannel = messageChannelById.get(
        association.messageChannelId,
      );

      if (!isDefined(messageChannel)) {
        continue;
      }

      if (
        messageChannel.visibility ===
          MessageChannelVisibility.SHARE_EVERYTHING ||
        this.isMessageChannelOwnedByViewer({ messageChannel, viewer })
      ) {
        fullyVisibleMessageIds.add(association.messageId);
      } else if (
        messageChannel.visibility === MessageChannelVisibility.SUBJECT
      ) {
        subjectVisibleMessageIds.add(association.messageId);
      }
    }

    return { fullyVisibleMessageIds, subjectVisibleMessageIds };
  }

  private isMessageChannelOwnedByViewer({
    messageChannel,
    viewer,
  }: {
    messageChannel: MessageChannelEntity;
    viewer: ChannelContentViewer;
  }): boolean {
    // Email connections carry no applicationId, so an application only sees through channels it created itself
    return (
      (isDefined(viewer.userWorkspaceId) &&
        messageChannel.connectedAccount.userWorkspaceId ===
          viewer.userWorkspaceId) ||
      (isDefined(viewer.applicationId) &&
        messageChannel.connectedAccount.applicationId === viewer.applicationId)
    );
  }
}
